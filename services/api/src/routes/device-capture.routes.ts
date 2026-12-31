import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma, AlertType, AlertSeverity, AlertStatus, MessageChannel, MessageType, MessageDirection } from '@field-ops/db';
import { createLogger, matchViolation, ERROR_CODES } from '@field-ops/shared';
import { authenticateDevice, requireAssignedDevice } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';

const logger = createLogger('api:device-capture');

export const deviceCaptureRouter: Router = Router();
deviceCaptureRouter.use(authenticateDevice);

// One message the agent read on the phone, from any app.
const capturedSchema = z.object({
  // Stable id the agent builds (e.g. hash of app + time + text), so a resend is not stored twice
  clientKey: z.string().min(1).max(200),
  channel: z.nativeEnum(MessageChannel),
  appPackage: z.string().max(200).optional(),
  direction: z.nativeEnum(MessageDirection),
  type: z.nativeEnum(MessageType).default(MessageType.TEXT),
  content: z.string().max(10_000).optional(),
  contactName: z.string().max(200).optional(),
  timestamp: z.string().datetime(),
});

const batchSchema = z.array(capturedSchema).min(1).max(200);

deviceCaptureRouter.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { deviceId, employeeId } = requireAssignedDevice(req);
    const items = batchSchema.parse(req.body);

    let stored = 0;
    let flagged = 0;
    let duplicates = 0;

    for (const item of items) {
      // Namespace the key with the device so two phones cannot collide
      const sourceKey = `${deviceId}:${item.clientKey}`;
      const reason = matchViolation(item.content);

      try {
        const message = await prisma.message.create({
          data: {
            sourceKey,
            employeeId,
            deviceId,
            channel: item.channel,
            appPackage: item.appPackage ?? null,
            contactName: item.contactName ?? null,
            direction: item.direction,
            type: item.type,
            content: item.content ?? null,
            timestamp: new Date(item.timestamp),
            isFlagged: reason !== null,
            flagReason: reason,
            flaggedAt: reason ? new Date() : null,
          },
          select: { id: true },
        });
        stored++;

        if (reason) {
          flagged++;
          await raiseAlert(employeeId, message.id, item.channel, reason);
        }
      } catch (err) {
        // Unique violation on sourceKey means the agent already sent this one
        if (err && typeof err === 'object' && 'code' in err && (err as { code?: string }).code === 'P2002') {
          duplicates++;
          continue;
        }
        throw err;
      }
    }

    await prisma.device.update({ where: { id: deviceId }, data: { lastSeenAt: new Date() } }).catch(() => {});

    logger.info('Device capture stored', { deviceId, stored, flagged, duplicates });
    res.json({ success: true, data: { stored, flagged, duplicates } });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Invalid capture payload'));
    }
    next(err);
  }
});

async function raiseAlert(
  employeeId: string,
  messageId: string,
  channel: MessageChannel,
  reason: string,
): Promise<void> {
  try {
    await prisma.alert.create({
      data: {
        type: AlertType.MESSAGE_VIOLATION,
        severity: AlertSeverity.HIGH,
        status: AlertStatus.OPEN,
        employeeId,
        title: `Violation détectée (${channel})`,
        description: `Message signalé : ${reason}`,
        metadata: { messageId, reason, channel },
      },
    });

    const alertEngineUrl = process.env.ALERT_ENGINE_INTERNAL_URL;
    if (alertEngineUrl) {
      await fetch(`${alertEngineUrl}/internal/notify`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-secret': process.env.INTERNAL_SERVICE_SECRET ?? '',
        },
        body: JSON.stringify({ type: 'MESSAGE_VIOLATION', employeeId, reason, messageId, channel }),
        signal: AbortSignal.timeout(5000),
      }).catch((e) => logger.warn('Alert engine notify failed', { error: e instanceof Error ? e.message : String(e) }));
    }
  } catch (err) {
    logger.error('Failed to raise capture alert', { error: err instanceof Error ? err.message : String(err) });
  }
}
