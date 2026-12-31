import { Router, Request, Response } from 'express';
import { z, ZodError } from 'zod';
import { prisma, Prisma } from '@field-ops/db';
import { parsePagination, buildMeta, createLogger, normalizePhone, ERROR_CODES } from '@field-ops/shared';

const logger = createLogger('creator-module:creators');
export const creatorRouter: Router = Router();

const createCreatorSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().transform(normalizePhone).pipe(z.string().regex(/^\+\d{10,15}$/)),
  email: z.string().email().optional(),
  tiktokHandle: z.string().optional(),
  instagramHandle: z.string().optional(),
  youtubeHandle: z.string().optional(),
  commissionRate: z.number().min(0).max(100),
  employeeId: z.string().optional(),
});

const updateCreatorSchema = createCreatorSchema.omit({ employeeId: true }).partial().extend({
  email: z.string().email().nullable().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

function sendError(res: Response, err: unknown): void {
  if (err instanceof ZodError) {
    res.status(400).json({ error: ERROR_CODES.VALIDATION_ERROR, details: err.flatten().fieldErrors });
  } else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    res.status(409).json({ error: ERROR_CODES.ALREADY_EXISTS });
  } else if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    res.status(404).json({ error: ERROR_CODES.NOT_FOUND });
  } else {
    logger.error('Request failed', { error: err instanceof Error ? err.message : String(err) });
    res.status(500).json({ error: ERROR_CODES.INTERNAL_ERROR });
  }
}

creatorRouter.get('/', async (req: Request, res: Response) => {
  const { skip, take, page, limit } = parsePagination(req.query);

  const [creators, total] = await Promise.all([
    prisma.creator.findMany({
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { submissions: true, commissions: true } },
      },
    }),
    prisma.creator.count(),
  ]);

  res.json({ success: true, data: creators, meta: buildMeta(total, page, limit) });
});

creatorRouter.get('/:id', async (req: Request, res: Response) => {
  const creatorId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const creator = await prisma.creator.findUnique({
    where: { id: creatorId },
    include: {
      submissions: { orderBy: { createdAt: 'desc' }, take: 10 },
      commissions: { orderBy: { period: 'desc' }, take: 3 },
    },
  });

  if (!creator) {
    res.status(404).json({ error: 'Creator not found' });
    return;
  }

  res.json({ success: true, data: creator });
});

creatorRouter.post('/', async (req: Request, res: Response) => {
  try {
    const body = createCreatorSchema.parse(req.body);

    const creator = await prisma.creator.create({ data: { ...body, commissionRate: body.commissionRate } });
    logger.info('Creator created', { id: creator.id });
    res.status(201).json({ success: true, data: creator });
  } catch (err) {
    sendError(res, err);
  }
});

creatorRouter.patch('/:id', async (req: Request, res: Response) => {
  try {
    const body = updateCreatorSchema.parse(req.body);
    const creator = await prisma.creator.update({ where: { id: String(req.params.id) }, data: body });
    res.json({ success: true, data: creator });
  } catch (err) {
    sendError(res, err);
  }
});
