import { Router, Request, Response, IRouter } from 'express';
import { verifyHmac, secretMatches, sha256Hex, createLogger } from '@field-ops/shared';
import { prisma } from '@field-ops/db';
import { waEventsQueue } from '../queues';

const logger = createLogger('whatsapp-logger:webhook');
export const webhookRouter: IRouter = Router();

// Accepts "Authorization: Bearer <secret>" (a fixed header Evolution API can send)
// or an HMAC of the raw body in x-webhook-signature
function isAuthentic(req: Request): boolean {
  const secret = process.env.WHATSAPP_WEBHOOK_SECRET;
  if (!secret) return false;

  const signature = req.headers['x-webhook-signature'];
  if (typeof signature === 'string') {
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
    return rawBody !== undefined && verifyHmac(rawBody.toString('utf8'), secret, signature);
  }

  return secretMatches(req.headers.authorization, `Bearer ${secret}`);
}

webhookRouter.post('/evolution', async (req: Request, res: Response) => {
  if (!isAuthentic(req)) {
    logger.warn('Unauthenticated webhook rejected');
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  // Must ACK Evolution API in <200ms
  res.json({ received: true });

  const event = req.body as EvolutionWebhookEvent;

  try {
    const payloadStr = JSON.stringify(event);
    const hash = sha256Hex(payloadStr);
    const payloadBytes = Buffer.byteLength(payloadStr, 'utf8');

    // Immutable raw event insert (upsert deduplicates retries)
    const raw = await prisma.rawWebhookEvent.upsert({
      where: { sha256Hash: hash },
      update: {},
      create: {
        sha256Hash: hash,
        event: event.event ?? 'unknown',
        instance: event.instance ?? 'unknown',
        rawPayload: event as object,
        payloadBytes,
      },
    });

    // Only enqueue if newly inserted (not already processed)
    if (!raw.processedAt) {
      await waEventsQueue.add(
        event.event ?? 'unknown',
        { rawEventId: raw.id, event },
        { attempts: 3, backoff: { type: 'exponential', delay: 2000 } },
      );
    }
  } catch (err) {
    logger.error('Failed to store raw webhook event', {
      error: err instanceof Error ? err.message : String(err),
      event: event.event,
    });
  }
});

export interface EvolutionWebhookEvent {
  event: string;
  instance: string;
  data: Record<string, unknown>;
  destination?: string;
  date_time?: string;
  sender?: string;
  server_url?: string;
}
