# On-device message capture — Android

> ⚠️ **Not built or tested on this machine** (no Android SDK, no device). The
> `android/` project was generated from the React Native 0.76 template and wired
> up, but the first real test is yours, in Android Studio on a phone.

## What it does
On a **company-owned** phone enrolled through the agent, two Android services
read messages and the app uploads them to `POST /api/v1/device-capture`, where
they are screened and shown on the dashboard **Messages** page next to WhatsApp.

- **CaptureNotificationListener** — text of every incoming message, any app
  (Messenger, Telegram, Instagram, SMS, …). Catches **incoming**.
- **CaptureAccessibilityService** — on-screen chat text, including what the
  employee **types and sends** (outgoing).

Lawful employee monitoring **only** on company-owned devices with the monitoring
disclosed in the employment contract. It does not record calls and skips
password fields.

### What it does NOT catch (tell the client plainly)
- The employee's **own second phone** — the company phone sees nothing of it.
- Exact photo/video content (only the text/preview).
- A message deleted before its notification arrives, or disappearing messages.

## Where the code lives (already in place)
- `android/app/src/main/java/ma/fieldops/agent/capture/` — the two services, the
  RN module (`CaptureModule`) and its package (`CapturePackage`).
- `CapturePackage` is registered in `MainApplication.kt`.
- The two services and the accessibility config are declared in
  `android/app/src/main/AndroidManifest.xml` + `res/xml/`.
- JS side: `src/native/capture.ts` (bridge) and `src/services/capture.service.ts`
  (offline queue + batched upload), started from `src/App.tsx`.

## Build it
From `apps/agent` on a machine with Android Studio / the Android SDK:

1. Create `android/local.properties` with your SDK path, e.g.
   `sdk.dir=/Users/you/Library/Android/sdk` (Windows: `sdk.dir=C\:\\Users\\you\\AppData\\Local\\Android\\Sdk`).
2. Set the API address for the build (the app reads `REACT_NATIVE_API_URL`),
   pointing at your API domain, e.g. with `react-native-config`.
3. Install dependencies at the repo root: `pnpm install`.
4. Run it: `pnpm --filter @field-ops/agent android` (debug) or
   `pnpm --filter @field-ops/agent build:android` (release APK).
5. **Grant the two permissions once** on the device: Notification access and the
   Accessibility service. In a fully-managed (device-owner) setup, pre-grant
   them from the MDM policy instead of asking the user.

## Still to do
- **Enrolment**: `mdm.service.enroll()` exists but no screen calls it yet. In
  Android Enterprise QR provisioning the enrolment token arrives as a
  provisioning extra; read it and call `enroll()` on first run.
- **Accessibility tuning**: view ids differ per app and version. The reader
  grabs the first editable, non-password field on a click; verify per app on
  real devices and adjust `CaptureAccessibilityService.findEditableText`.
