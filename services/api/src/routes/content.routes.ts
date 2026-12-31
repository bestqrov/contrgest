import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma, ContentStatus } from '@field-ops/db';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { callService } from '../services/internal-client';
import { parsePagination, buildMeta, getPresignedUrl, ERROR_CODES, EVIDENCE_BUCKET } from '@field-ops/shared';

export const contentRouter: Router = Router();
contentRouter.use(authenticate, requireRole('ADMIN'));

contentRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { skip, take, page, limit } = parsePagination(req.query);
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const status = z.nativeEnum(ContentStatus).optional().parse(req.query.status);

    const where = {
      ...(status ? { status } : {}),
      ...(search ? {
        OR: [
          { title: { contains: search, mode: 'insensitive' as const } },
          { submissionNumber: { contains: search, mode: 'insensitive' as const } },
          { creator: { firstName: { contains: search, mode: 'insensitive' as const } } },
          { creator: { lastName: { contains: search, mode: 'insensitive' as const } } },
        ],
      } : {}),
    };

    const [submissions, total] = await Promise.all([
      prisma.contentSubmission.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, submissionNumber: true, platform: true, contentType: true, title: true, description: true,
          status: true, reviewNotes: true, reviewedAt: true, createdAt: true,
          creator: { select: { id: true, firstName: true, lastName: true } },
          _count: { select: { commissions: true } },
        },
      }),
      prisma.contentSubmission.count({ where }),
    ]);

    res.json({
      success: true,
      data: submissions.map(({ _count, ...submission }) => ({ ...submission, inCommission: _count.commissions > 0 })),
      meta: buildMeta(total, page, limit),
    });
  } catch (err) {
    next(err);
  }
});

// The file goes straight through to content-guard, which checks and stores it
contentRouter.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const contentType = req.headers['content-type'];
    if (!contentType?.startsWith('multipart/form-data')) {
      throw new AppError(400, ERROR_CODES.INVALID_PAYLOAD, 'Expected a multipart form');
    }

    const data = await callService('content', '/submissions', {
      method: 'POST',
      stream: { body: req, contentType },
      timeoutMs: 10 * 60_000,
    });
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

const reviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  reviewNotes: z.string().optional(),
});

contentRouter.patch('/:id/review', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = reviewSchema.parse(req.body);
    const id = String(req.params.id);

    await callService('content', `/review/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      json: { ...body, reviewedBy: req.employee!.id },
    });
    await prisma.auditLog.create({
      data: {
        actorId: req.employee!.id, actorType: 'EMPLOYEE', action: 'UPDATE',
        resource: 'ContentSubmission', resourceId: id, newValue: body,
      },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Short-lived link to the stored file
contentRouter.get('/:id/file', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const submission = await prisma.contentSubmission.findUnique({
      where: { id: String(req.params.id) },
      select: { fileUrl: true },
    });
    // Older submissions whose upload failed hold a word such as "local" instead of a storage path
    if (!submission?.fileUrl.includes('/')) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'File not found');

    res.json({ success: true, data: { url: await getPresignedUrl(EVIDENCE_BUCKET, submission.fileUrl, 3600) } });
  } catch (err) {
    next(err);
  }
});
