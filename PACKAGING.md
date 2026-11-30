# ShopGrid — backup, sync, and downloads

## Current GitHub publishing limitation

The connected GitHub App can push source code but GitHub rejected `.github/workflows/*` with **missing workflows permission**. The GitHub source snapshot therefore includes the prepared workflows in `build-workflows/` instead. To enable Actions, either grant Workflows read/write permission to the connection and ask to publish again, or use your own GitHub browser session to create these files on `main`:

- `.github/workflows/packages.yml` — copy `build-workflows/packages.yml`
- `.github/workflows/backend.yml` — copy `build-workflows/backend.yml`

Then open Actions → Build ShopGrid packages → Run workflow. No APK, IPA, or EXE has been built yet. iOS output remains unsigned and cannot be installed without Apple signing.

## App icon

The original ShopGrid icon combines a market canopy with a four-cell inventory grid in sage, cream, and gold. The vector master is `src/app/App.tsx`; run `pnpm run icons` to export SVG, 1024px PNG, 64px favicon, and 180px Apple touch icon. Capacitor generates platform-specific Android/iOS icon sets from `assets/icon-only.png`; Electron uses the same original icon. Install `sharp` platform binaries when installing dependencies if your package-manager policy blocks native modules.

## Supported OS targets

- **Windows 10 and Windows 11, x64**: Electron packages its own Chromium runtime, so the system browser is not used. Windows on ARM / 32-bit Windows are not included in the current installer target.
- **Android 8.0+**: generated Gradle projects explicitly use minimum SDK 26. Keep Android System WebView updated. The app includes a legacy JavaScript bundle for older webviews.
- **iPhone iOS 14.0+**: Capacitor core, CLI, Android, and iOS are aligned on 7.6.11 (Capacitor 8 requires iOS 15). The Xcode and CocoaPods deployment targets are set to 14.0. The prepared iOS workflow uses the CocoaPods workspace.

The web build transpiles legacy JavaScript, includes missing standard-library features and a cryptographically secure `randomUUID` fallback, and flattens CSS cascade layers for iOS 14. These are **configured targets, not device certification**. Physical-device testing and native builds remain necessary.

Feature exceptions: native/browser camera permissions are required; iOS 14.0–14.2 lacks browser MediaRecorder, so recording is unavailable there (text and attached media remain available). Camera barcode detection and external-folder recording depend on browser APIs; native mobile external-storage support is not yet implemented. iOS packages still require Apple signing to install.

**Workflow update needed:** if you already created `.github/workflows/packages.yml`, replace its contents with the updated `build-workflows/packages.yml` before building. The iOS build now needs `-workspace ios/App/App.xcworkspace` rather than `-project` for Capacitor 7. The integration still cannot upload workflow changes on your behalf.

## Receipt storage
Keep compact sales records in the database, tied to the authenticated user's ID. Receipts are rendered from those records: no receipt PDFs or video files are stored in the database. Print / Save PDF uses the browser/system print dialog; Download receipt saves a text copy. Browser download settings can ask where to save (including an external drive). Never make an external drive mandatory for sales.

## Accounts and Supabase
The linked Supabase project is configured, but at the time of implementation the edge-function health endpoint returned HTTP 404. Cross-device sync is NOT live until the backend is deployed.

1. In Supabase SQL Editor, run `supabase/schema.sql` to ensure the private KV table exists.
2. In your chosen GitHub repository: Settings → Secrets and variables → Actions → create `SUPABASE_ACCESS_TOKEN` with a Supabase personal access token that can deploy to this project. Do not put it in application code or chat.
3. Run Actions → Deploy Supabase backend → Run workflow. The function validates Supabase Auth user tokens itself, so its deployment intentionally disables the gateway JWT check.
4. Check `/functions/v1/make-server-0258b305/health` returns `{"status":"ok"}`.
5. Register / verify email / sign in on device A. Wait for **Cloud synced**, then sign in using the same email/password on device B. Private store data is keyed by user ID. Tokens auto-refresh using the Supabase SDK. Local caches are separated by account.
6. Sync checks every five seconds. Updates use an optimistic revision check. A conflict stops cloud writes instead of silently overwriting another device. Export the local backup before reloading; compare the records before restoring. This snapshot approach is intended for a small shop, not high-concurrency multi-counter deployments.

Backups include products, full sales/receipts, expenses, store profile, and theme/language. They exclude auth tokens, PIN hashes, shared chat, and camera files. Shared chat is community data, not owned by one store; recordings remain ordinary files in their chosen folders. Restore validates the backup and asks before replacing store records. Keep an offline backup before restore. PIN is a local convenience lock, not encryption or a substitute for device security.

## Download the app
Until a package build runs successfully, use the published web app; no installable package has been produced yet. Figma Make's code export / GitHub integration can export the project source (source ZIP is not an installer).

After pushing this project to your selected GitHub repository:
- Actions → Build ShopGrid packages → Run workflow.
- Open the successful run → Artifacts → download and unzip the artifact.
- Android: `ShopGrid-Android-debug` contains a debug-signed APK for testing. Android may require allowing installation from that source. Production distribution needs your own stable release keystore and release-signing configuration.
- Windows: `ShopGrid-Windows-unsigned` contains an unsigned NSIS `.exe` installer. SmartScreen may warn. Production signing needs a code-signing certificate.
- iOS: `ShopGrid-iOS-UNSIGNED-not-installable` contains an **unsigned `.ipa`**, useful only as a build artifact. It cannot be installed directly. An installable IPA / TestFlight release requires your Apple Developer team, bundle identifier registration, signing certificate, and provisioning profile configured in CI. Never share private signing keys in chat.

The initial workflows are prepared but have NOT been run on GitHub. Native camera/microphone, barcode support, print, file picker, and downloads must be tested on each platform. The browser's File System Access API is not available on all native webviews; external-folder CCTV recording currently requires a supported Chromium browser. Native mobile recording to external folders needs a native storage plugin before production use. Google-hosted fonts also require connectivity on a first load.

The supplied app ID is `com.shopgrid.app`; replace it with your owned unique bundle ID before store distribution. Desktop uses Electron; mobile uses Capacitor. No changes to Figma's publishing lifecycle are required.
