import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '@field-ops/db';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { callService } from '../services/internal-client';
import { parsePagination, buildMeta } from '@field-ops/shared';

// Reads come from the database; writes go through creator-module, which owns the rules
export const creatorRouter: Router = Router();
creatorRouter.use(authenticate, requireRole('ADMIN'));

const byName = (search: string) => [
  { firstName: { contains: search, mode: 'insensitive' as const } },
  { lastName: { contains: search, mode: 'insensitive' as const } },
];

creatorRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { skip, take, page, limit } = parsePagination(req.query);
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;

    const where = {
      ...(status ? { status } : {}),
      ...(search ? { OR: [...byName(search), { phone: { contains: search } }] } : {}),
    };

    const [creators, total] = await Promise.all([
      prisma.creator.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { submissions: true } } },
      }),
      prisma.creator.count({ where }),
    ]);

    res.json({ success: true, data: creators, meta: buildMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
});

creatorRouter.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await callService('creators', '/creators', { method: 'POST', json: req.body });
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

creatorRouter.patch('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await callService('creators', `/creators/${encodeURIComponent(String(req.params.id))}`, {
      method: 'PATCH',
      json: req.body,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

creatorRouter.get('/commissions', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { skip, take, page, limit } = parsePagination(req.query);
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;

    const where = {
      ...(req.query.isPaid !== undefined ? { isPaid: req.query.isPaid === 'true' } : {}),
      ...(search ? { creator: { OR: byName(search) } } : {}),
    };

    const [commissions, total] = await Promise.all([
      prisma.commission.findMany({
        where,
        skip,
        take,
        orderBy: [{ period: 'desc' }, { createdAt: 'desc' }],
        include: {
          creator: { select: { id: true, firstName: true, lastName: true } },
          _count: { select: { lines: true } },
        },
      }),
      prisma.commission.count({ where }),
    ]);

    res.json({ success: true, data: commissions, meta: buildMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
});

creatorRouter.patch('/commissions/:id/pay', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const paymentRef = typeof req.body.paymentRef === 'string' && req.body.paymentRef ? req.body.paymentRef : undefined;

    await callService('creators', `/commissions/${encodeURIComponent(id)}/pay`, { method: 'PATCH', json: { paymentRef } });
    await prisma.auditLog.create({
      data: {
        actorId: req.employee!.id, actorType: 'EMPLOYEE', action: 'UPDATE',
        resource: 'Commission', resourceId: id, newValue: { isPaid: true, paymentRef },
      },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});
