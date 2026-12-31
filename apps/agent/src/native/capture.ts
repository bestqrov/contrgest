// Bridge to the native capture modules (Android only).
//
// Two native services feed this bridge:
//   - CaptureNotificationListener  (NotificationListenerService): the text of
//     every incoming notification, i.e. incoming messages of any app.
//   - CaptureAccessibility         (AccessibilityService): on-screen chat text,
//     including what the employee types (outgoing).
//
// Each emits a `CapturedMessage` on the 'FieldOpsCapture' event. The native
// side is responsible only for reading and emitting; batching, de-duplication
// and upload live in capture.service.ts so they can evolve without a rebuild.
//
// This file is written against the native API below but has NOT been built on a
// device — see apps/agent/native/README.md for the Android project it needs.
import { NativeModules, NativeEventEmitter, Platform } from 'react-native';

export type CaptureChannel =
  | 'WHATSAPP' | 'MESSENGER' | 'INSTAGRAM' | 'TELEGRAM' | 'SIGNAL' | 'SMS' | 'OTHER';

export interface CapturedMessage {
  /** Android package that produced it, e.g. com.facebook.orca */
  appPackage: string;
  channel: CaptureChannel;
  direction: 'INBOUND' | 'OUTBOUND';
  /** Display name or number shown next to the message, when the app exposes it */
  contactName?: string;
  text: string;
  /** Epoch milliseconds */
  timestamp: number;
}

interface CaptureNative {
  /** True once the user has granted the notification-access special permission. */
  isNotificationAccessGranted(): Promise<boolean>;
  /** Opens the system screen where the user grants notification access. */
  openNotificationAccessSettings(): void;
  /** True once the accessibility service is enabled for this app. */
  isAccessibilityGranted(): Promise<boolean>;
  /** Opens the system accessibility settings screen. */
  openAccessibilitySettings(): void;
  /** Package → channel map, so the native side tags messages consistently. */
  setWatchedApps(map: Record<string, CaptureChannel>): void;
}

const native = (NativeModules.FieldOpsCapture ?? null) as CaptureNative | null;

// Which apps we tag, and under which channel. Unknown chat apps still come
// through as OTHER from the native listener; this map only sets the label.
export const WATCHED_APPS: Record<string, CaptureChannel> = {
  'com.facebook.orca': 'MESSENGER',
  'com.facebook.mlite': 'MESSENGER',
  'com.instagram.android': 'INSTAGRAM',
  'org.telegram.messenger': 'TELEGRAM',
  'org.thoughtcrime.securesms': 'SIGNAL',
  'com.google.android.apps.messaging': 'SMS',
  // WhatsApp is already captured server-side through Evolution API, but keep it
  // here too for phones that are not linked to the gateway.
  'com.whatsapp': 'WHATSAPP',
  'com.whatsapp.w4b': 'WHATSAPP',
};

export const captureAvailable = Platform.OS === 'android' && native !== null;

export const captureNative = native;

export function onCapturedMessage(handler: (m: CapturedMessage) => void): () => void {
  if (!native) return () => {};
  const emitter = new NativeEventEmitter(NativeModules.FieldOpsCapture);
  const sub = emitter.addListener('FieldOpsCapture', handler);
  return () => sub.remove();
}
