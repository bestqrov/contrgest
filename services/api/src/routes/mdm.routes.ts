import { Router, Request, Response, NextFunction } from 'express';
import { createLogger, ERROR_CODES } from '@field-ops/shared';
import { AppError } from '../middleware/error.middleware';

const logger = createLogger('api:mdm');

// Device-facing MDM endpoints. The mdm-service is not exposed to the internet,
// so the phone reaches these through the public API gateway, which forwards
// them unchanged. Authentication is the device's own (enrolment token in the
// body, or the x-device-token header); no employee login is involved.
export const mdmRouter: Router = Router();

const MDM_URL = () => process.env.MDM_SERVICE_INTERNAL_URL || 'http://localhost:4005';

/** Forwards a request to mdm-service and relays its status and JSON back as is. */
async function forward(
  res: Response,
  path: string,
  body: unknown,
  extraHeaders: Record<string, string> = {},
): Promise<void> {
  let upstream: Awaited<ReturnType<typeof fetch>>;
  try {
    upstream = await fetch(`${MDM_URL()}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...extraHeaders },
      body: JSON.stringify(body ?? {}),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    logger.error('mdm-service unreachable', { path, error: err instanceof Error ? err.message : String(err) });
    throw new AppError(502, ERROR_CODES.SERVICE_UNAVAILABLE, 'MDM service is unavailable');
  }
  const text = await upstream.text();
  res.status(upstream.status).type('application/json').send(text || '{}');
}

// The phone finishes enrolment with the one-time token it was given.
mdmRouter.post('/enrollment/complete', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await forward(res, '/enrollment/complete', req.body);
  } catch (err) {
    next(err);
  }
});

// The phone's heartbeat; the device token travels in the header.
mdmRouter.post('/devices/:deviceId/checkin', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers['x-device-token'];
    const deviceId = String(req.params.deviceId);
    await forward(res, `/devices/${encodeURIComponent(deviceId)}/checkin`, req.body,
      typeof token === 'string' ? { 'x-device-token': token } : {});
  } catch (err) {
    next(err);
  }
});
