# On-device message capture — Android build

> ⚠️ **Not built or tested here.** The repository has no `android/` folder and no
> Android toolchain on the machine it was written on. The files in this folder
> are a scaffold: build and test them on your own machine with Android Studio.
> Treat the first on-device run as the real test.

## What this does
On a **company-owned** phone enrolled through the agent (QR provisioning), two
Android services read messages and the app uploads them to
`POST /api/v1/device-capture`, where they are screened and shown on the
dashboard **Messages** page next to the WhatsApp ones.

- **Notification listener** — text of every incoming message, any app
  (Messenger, Telegram, Instagram, SMS, …). Catches **incoming**.
- **Accessibility service** — on-screen chat text, including what the employee
  **types and sends** (outgoing).

This is lawful employee monitoring **only** on company-owned devices with the
monitoring disclosed in the employment contract. It does not record calls and
skips password fields.

### What it does NOT catch (tell the client plainly)
- The employee's **own second phone** — the company phone sees nothing of it.
- Exact photo/video content (only the text/preview).
- A message deleted before its notification arrives, or disappearing messages.

## Steps
1. **Generate the native project** (once), from `apps/agent`:
   ```bash
   npx @react-native-community/cli init FieldOpsAgent --version 0.76.3 --directory .tmp-rn
   ```
   Copy the generated `.tmp-rn/android` folder to `apps/agent/android`, then set
   the application id to `ma.fieldops.agent` in `android/app/build.gradle`
   (`applicationId`) and in the manifest `package`.
2. **Add the native sources**: copy `native/java/*.java` into
   `android/app/src/main/java/ma/fieldops/agent/capture/`.
3. **Register the package**: in `MainApplication`'s `getPackages()`, add
   `new ma.fieldops.agent.capture.CapturePackage()`.
4. **Manifest**: merge `native/AndroidManifest.snippet.xml` into
   `android/app/src/main/AndroidManifest.xml`, and add the string it notes to
   `res/values/strings.xml`.
5. **Accessibility config**: copy `native/accessibility_service_config.xml` to
   `android/app/src/main/res/xml/`.
6. **API address**: set `REACT_NATIVE_API_URL` for the build (e.g. with
   `react-native-config`), pointing at your API domain.
7. **Build & install**:
   ```bash
   pnpm --filter @field-ops/agent build:android
   ```
8. **Grant the two permissions once** on the device: Notification access and the
   Accessibility service. In a fully-managed (device-owner) setup you can
   pre-grant these from the MDM policy instead of asking the user.

## Tuning
Accessibility view ids differ per app and per version. The current reader grabs
the first editable, non-password field on a click; verify per app on real
devices and adjust `CaptureAccessibilityService.findEditableText` as needed.
