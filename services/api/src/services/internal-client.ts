import type { Readable } from 'stream';
import { createLogger, ERROR_CODES } from '@field-ops/shared';
import { AppError } from '../middleware/error.middleware';

const logger = createLogger('api:internal-client');

const SERVICES = {
  content: { env: 'CONTENT_GUARD_INTERNAL_URL', fallback: 'http://localhost:4002' },
  creators: { env: 'CREATOR_MODULE_INTERNAL_URL', fallback: 'http://localhost:4007' },
} as const;

interface InternalRequest {
  method: 'POST' | 'PATCH';
  json?: unknown;
  /** Forwarded as is, for file uploads */
  stream?: { body: Readable; contentType: string };
  timeoutMs?: number;
}

/** Calls one of our own services and returns the `data` of its answer. */
export async function callService<T>(
  service: keyof typeof SERVICES,
  path: string,
  { method, json, stream, timeoutMs = 15_000 }: InternalRequest,
): Promise<T> {
  const { env, fallback } = SERVICES[service];
  const init: RequestInit & { duplex?: 'half' } = {
    method,
    headers: {
      'x-internal-secret': process.env.INTERNAL_SERVICE_SECRET ?? '',
      'content-type': stream?.contentType ?? 'application/json',
    },
    signal: AbortSignal.timeout(timeoutMs),
    ...(stream
      ? { body: stream.body as unknown as NonNullable<RequestInit['body']>, duplex: 'half' as const }
      : { body: JSON.stringify(json ?? {}) }),
  };

  let response: Response;
  try {
    response = await fetch(`${process.env[env] || fallback}${path}`, init);
  } catch (err) {
    logger.error('Service unreachable', { service, path, error: err instanceof Error ? err.message : String(err) });
    throw new AppError(502, ERROR_CODES.SERVICE_UNAVAILABLE, `${service} service is unavailable`);
  }

  const body = (await response.json().catch(() => ({}))) as {
    data?: T; error?: string; message?: string; details?: unknown;
  };

  if (!response.ok) {
    // A 401 here means our own secret is wrong. Passing it on would log the user out.
    if (response.status === 401 || response.status >= 500) {
      logger.error('Service failed', { service, path, status: response.status, error: body.error });
      throw new AppError(502, ERROR_CODES.SERVICE_UNAVAILABLE, `${service} service failed`);
    }
    throw new AppError(response.status, body.error ?? ERROR_CODES.DEPENDENCY_ERROR, body.message ?? 'Request refused', body.details);
  }

  return body.data as T;
}
