import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma, ContentStatus } from '@field-ops/db';
import { createLogger, isInternalRequest, ERROR_CODES } from '@field-ops/shared';

const logger = createLogger('content-guard:review');
export const reviewRouter: Router = Router();

// Admin-only review endpoint — protected by internal secret
reviewRouter.use((req: Request, res: Response, next) => {
  if (!isInternalRequest(req)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  next();
});

const reviewSchema = z.object({
  status: z.nativeEnum(ContentStatus),
  reviewedBy: z.string(),
  reviewNotes: z.string().optional(),
  publishedUrl: z.string().url().optional(),
});

reviewRouter.patch('/:id', async (req: Request, res: Response) => {
  try {
    const body = reviewSchema.parse(req.body);
    const submissionId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    const submission = await prisma.contentSubmission.findUnique({
      where: { id: submissionId },
      include: { _count: { select: { commissions: true } } },
    });
    if (!submission) {
      res.status(404).json({ error: ERROR_CODES.NOT_FOUND });
      return;
    }

    if (submission._count.commissions > 0 && body.status !== submission.status) {
      res.status(409).json({ error: ERROR_CODES.CONFLICT, message: 'Already counted in a commission' });
      return;
    }

    const updated = await prisma.contentSubmission.update({
      where: { id: submissionId },
      data: {
        status: body.status,
        reviewedBy: body.reviewedBy,
        reviewedAt: new Date(),
        reviewNotes: body.reviewNotes,
        publishedUrl: body.publishedUrl,
        publishedAt: body.status === ContentStatus.APPROVED && body.publishedUrl ? new Date() : undefined,
      },
    });

    logger.info('Content reviewed', { id: submissionId, status: body.status, by: body.reviewedBy });
    res.json({ success: true, data: { id: updated.id, status: updated.status } });
  } catch (err) {
    logger.error('Review failed', { error: err instanceof Error ? err.message : String(err) });
    res.status(500).json({ error: 'Review failed' });
  }
});
