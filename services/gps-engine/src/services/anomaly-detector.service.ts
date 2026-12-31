import { prisma, type GpsTrack, AlertType, AlertSeverity, AlertStatus } from '@field-ops/db';
import { haversineDistanceKm, createLogger } from '@field-ops/shared';
import axios from 'axios';

const logger = createLogger('gps-engine:anomaly-detector');
const SPEED_THRESHOLD = parseFloat(process.env.GPS_ANOMALY_SPEED_THRESHOLD_KMH ?? '150');
const LOOKBACK_MS = 24 * 60 * 60_000; // first check after a restart

class AnomalyDetector {
  // Timestamp of the last good point per employee. Phones send points in batches, often late,
  // so progress follows the points themselves and not the clock.
  private lastGoodPoint = new Map<string, Date>();

  async runCheck(): Promise<void> {
    const employees = await prisma.employee.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true },
    });

    await Promise.allSettled(employees.map((e) => this.checkEmployee(e.id)));
  }

  private async checkEmployee(employeeId: string): Promise<void> {
    const now = new Date();
    const since = this.lastGoodPoint.get(employeeId) ?? new Date(now.getTime() - LOOKBACK_MS);

    const tracks = await prisma.gpsTrack.findMany({
      where: { employeeId, timestamp: { gte: since, lte: now }, isAnomaly: false },
      orderBy: { timestamp: 'asc' },
    });

    if (tracks.length === 0) return;

    let prev = tracks[0];
    for (const curr of tracks.slice(1)) {
      const speed = this.minimumSpeedKmh(prev, curr);

      if (speed > SPEED_THRESHOLD) {
        logger.warn('Speed anomaly detected', { employeeId, speed, threshold: SPEED_THRESHOLD });

        await prisma.gpsTrack.update({
          where: { id: curr.id },
          data: {
            isAnomaly: true,
            anomalyNote: `Impossible speed: ${speed.toFixed(1)} km/h (threshold: ${SPEED_THRESHOLD})`,
          },
        });

        await this.createAlert(employeeId, speed, curr.id);
      } else {
        prev = curr;
      }
    }

    this.lastGoodPoint.set(employeeId, prev.timestamp);
  }

  // Slowest speed that explains the move once GPS accuracy is taken into account,
  // so jitter between two close points is not reported
  private minimumSpeedKmh(a: GpsTrack, b: GpsTrack): number {
    const hours = (b.timestamp.getTime() - a.timestamp.getTime()) / 3_600_000;
    if (hours <= 0) return 0;

    const distanceKm = haversineDistanceKm(
      Number(a.latitude), Number(a.longitude), Number(b.latitude), Number(b.longitude),
    );
    const errorKm = ((a.accuracy ?? 0) + (b.accuracy ?? 0)) / 1000;
    return Math.max(0, distanceKm - errorKm) / hours;
  }

  private async createAlert(employeeId: string, speed: number, trackId: string): Promise<void> {
    const existing = await prisma.alert.findFirst({
      where: {
        type: AlertType.GPS_DEVIATION,
        employeeId,
        status: AlertStatus.OPEN,
        createdAt: { gte: new Date(Date.now() - 30 * 60_000) },
      },
    });

    if (existing) return; // Deduplicate alerts within 30 min window

    await prisma.alert.create({
      data: {
        type: AlertType.GPS_DEVIATION,
        severity: AlertSeverity.HIGH,
        status: AlertStatus.OPEN,
        employeeId,
        title: 'GPS Speed Anomaly Detected',
        description: `Calculated speed of ${speed.toFixed(1)} km/h exceeds threshold of ${SPEED_THRESHOLD} km/h`,
        metadata: { trackId, speed, threshold: SPEED_THRESHOLD },
      },
    });

    const alertEngineUrl = process.env.ALERT_ENGINE_INTERNAL_URL;
    if (alertEngineUrl) {
      await axios.post(
        `${alertEngineUrl}/internal/notify`,
        { type: 'GPS_DEVIATION', employeeId, speed },
        { headers: { 'x-internal-secret': process.env.INTERNAL_SERVICE_SECRET }, timeout: 5000 },
      ).catch(() => null);
    }
  }
}

export const anomalyDetector = new AnomalyDetector();
