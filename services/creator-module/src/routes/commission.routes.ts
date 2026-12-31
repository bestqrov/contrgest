import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '@field-ops/db';
import { parsePagination, buildMeta, createLogger, ERROR_CODES } from '@field-ops/shared';
import { commissionCalculator } from '../services/commission-calculator.service';

const logger = createLogger('creator-module:commissions');
export const commissionRouter: Router = Router();

commissionRouter.get('/', async (req: Request, res: Response) => {
  const { skip, take, page, limit } = parsePagination(req.query);
  const where = {
    ...(req.query.creatorId ? { creatorId: req.query.creatorId as string } : {}),
    ...(req.query.isPaid !== undefined ? { isPaid: req.query.isPaid === 'true' } : {}),
    ...(req.query.period ? { period: req.query.period as string } : {}),
  };

  const [commissions, total] = await Promise.all([
    prisma.commission.findMany({
      where,
      skip,
      take,
      orderBy: { period: 'desc' },
      include: { creator: { select: { firstName: true, lastName: true } } },
    }),
    prisma.commission.count({ where }),
  ]);

  res.json({ success: true, data: commissions, meta: buildMeta(total, page, limit) });
});

commissionRouter.post('/calculate', async (_req: Request, res: Response) => {
  commissionCalculator.calculateCurrentMonth().catch((e) =>
    logger.error('Manual calculation failed', { error: e.message }),
  );
  res.json({ success: true, message: 'Commission calculation triggered' });
});

commissionRouter.patch('/:id/pay', async (req: Request, res: Response) => {
  const parsed = z.object({ paymentRef: z.string().optional() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: ERROR_CODES.VALIDATION_ERROR });
    return;
  }

  const id = String(req.params.id);
  // One conditional update, so two clicks can never record two payments
  const { count } = await prisma.commission.updateMany({
    where: { id, isPaid: false },
    data: { isPaid: true, paidAt: new Date(), paymentRef: parsed.data.paymentRef },
  });

  if (count === 0) {
    const exists = await prisma.commission.count({ where: { id } });
    res.status(exists ? 409 : 404).json({ error: exists ? ERROR_CODES.CONFLICT : ERROR_CODES.NOT_FOUND });
    return;
  }

  res.json({ success: true, data: { id } });
});
