// Collects the messages the native listeners read on the phone, keeps them when
// offline, and uploads them in batches to POST /device-capture.
//
// Design notes:
//   - Deduplication is server-side (unique sourceKey), so a resend after a crash
//     or a flaky network is safe. We still de-dupe locally to save bandwidth.
//   - The device token (stored by mdm.service on enrolment) authenticates the
//     upload; no employee login is required, so capture keeps working in the
//     background after the screen is locked.
//
// NOT yet built on a device — see apps/agent/native/README.md.
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onCapturedMessage, captureAvailable, captureNative, WATCHED_APPS, type CapturedMessage, type CaptureChannel } from '../native/capture';

const API_BASE = process.env.REACT_NATIVE_API_URL ?? 'https://api.yourcompany.ma';
const QUEUE_KEY = '@capture_queue';
const FLUSH_INTERVAL_MS = 60_000;
const MAX_BATCH = 100;
const MAX_QUEUE = 2_000; // cap so a long offline stretch cannot fill storage

interface QueuedItem {
  clientKey: string;
  channel: CaptureChannel;
  appPackage: string;
  direction: 'INBOUND' | 'OUTBOUND';
  type: 'TEXT';
  content: string;
  contactName?: string;
  timestamp: string; // ISO
}

// djb2: a short, stable id per message so resends de-duplicate server-side
function keyOf(m: CapturedMessage): string {
  const basis = `${m.appPackage}|${m.direction}|${m.timestamp}|${m.text}`;
  let h = 5381;
  for (let i = 0; i < basis.length; i++) h = ((h << 5) + h + basis.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

class CaptureService {
  private queue: QueuedItem[] = [];
  private seen = new Set<string>();
  private timer?: ReturnType<typeof setInterval>;
  private unsubscribe?: () => void;
  private started = false;

  async initialize(): Promise<void> {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    if (raw) {
      try {
        this.queue = JSON.parse(raw);
        for (const q of this.queue) this.seen.add(q.clientKey);
      } catch { this.queue = []; }
    }
    if (captureAvailable) captureNative?.setWatchedApps(WATCHED_APPS);
  }

  /** True when the two special permissions are granted; the UI nudges the user otherwise. */
  async permissionsGranted(): Promise<boolean> {
    if (!captureAvailable || !captureNative) return false;
    const [notif, acc] = await Promise.all([
      captureNative.isNotificationAccessGranted(),
      captureNative.isAccessibilityGranted(),
    ]);
    return notif && acc;
  }

  start(): void {
    if (this.started || !captureAvailable) return;
    this.started = true;
    this.unsubscribe = onCapturedMessage((m) => this.enqueue(m));
    this.timer = setInterval(() => { void this.flush(); }, FLUSH_INTERVAL_MS);
    void this.flush();
  }

  stop(): void {
    this.started = false;
    this.unsubscribe?.();
    if (this.timer) clearInterval(this.timer);
  }

  private enqueue(m: CapturedMessage): void {
    const text = (m.text ?? '').trim();
    if (!text) return;
    const clientKey = keyOf(m);
    if (this.seen.has(clientKey)) return;
    this.seen.add(clientKey);

    this.queue.push({
      clientKey,
      channel: m.channel ?? WATCHED_APPS[m.appPackage] ?? 'OTHER',
      appPackage: m.appPackage,
      direction: m.direction,
      type: 'TEXT',
      content: text.slice(0, 10_000),
      contactName: m.contactName,
      timestamp: new Date(m.timestamp).toISOString(),
    });
    if (this.queue.length > MAX_QUEUE) this.queue.splice(0, this.queue.length - MAX_QUEUE);
    void this.persist();
  }

  private async persist(): Promise<void> {
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(this.queue)).catch(() => {});
  }

  private async flush(): Promise<void> {
    if (this.queue.length === 0) return;
    const token = await AsyncStorage.getItem('@device_token');
    if (!token) return; // not enrolled yet

    const batch = this.queue.slice(0, MAX_BATCH);
    try {
      await axios.post(`${API_BASE}/api/v1/device-capture`, batch, {
        headers: { 'x-device-token': token },
        timeout: 30_000,
      });
      // Drop only what we sent; anything queued meanwhile stays
      this.queue = this.queue.slice(batch.length);
      await this.persist();
      if (this.queue.length > 0) void this.flush();
    } catch {
      // Keep the queue and retry on the next interval
    }
  }
}

export const captureService = new CaptureService();
