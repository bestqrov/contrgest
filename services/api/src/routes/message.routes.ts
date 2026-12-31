import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '@field-ops/db';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { parsePagination, buildMeta, getPresignedUrl, ERROR_CODES, EVIDENCE_BUCKET } from '@field-ops/shared';

export const messageRouter: Router = Router();
messageRouter.use(authenticate, requireRole('ADMIN'));

messageRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { skip, take, page, limit } = parsePagination(req.query);
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;

    const where = {
      ...(req.query.isFlagged !== undefined ? { isFlagged: req.query.isFlagged === 'true' } : {}),
      ...(req.query.isDeleted === 'true' ? { deletedAt: { not: null } } : {}),
      ...(typeof req.query.channel === 'string' && req.query.channel ? { channel: req.query.channel as never } : {}),
      ...(search ? {
        OR: [
          { content: { contains: search, mode: 'insensitive' as const } },
          { contactName: { contains: search, mode: 'insensitive' as const } },
          { contactPhone: { contains: search } },
          { employee: { firstName: { contains: search, mode: 'insensitive' as const } } },
          { employee: { lastName: { contains: search, mode: 'insensitive' as const } } },
        ],
      } : {}),
    };

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where,
        skip,
        take,
        orderBy: { timestamp: 'desc' },
        select: {
          id: true, contactPhone: true, contactName: true, direction: true, type: true, content: true,
          channel: true, appPackage: true,
          mediaLocalPath: true, timestamp: true, isGroupMessage: true, groupName: true,
          isFlagged: true, flagReason: true, deletedAt: true,
          employee: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
      prisma.message.count({ where }),
    ]);

    res.json({
      success: true,
      data: messages.map(({ mediaLocalPath, ...message }) => ({ ...message, hasMedia: mediaLocalPath !== null })),
      meta: buildMeta(total, page, limit),
    });
  } catch (err) {
    next(err);
  }
});

// Short-lived link to the archived media
messageRouter.get('/:id/media', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const message = await prisma.message.findUnique({
      where: { id: String(req.params.id) },
      select: { mediaLocalPath: true },
    });
    if (!message?.mediaLocalPath) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Media not found');

    res.json({ success: true, data: { url: await getPresignedUrl(EVIDENCE_BUCKET, message.mediaLocalPath, 3600) } });
  } catch (err) {
    next(err);
  }
});
