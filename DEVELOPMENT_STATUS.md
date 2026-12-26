# Development Status

**Last reviewed:** 2026-12-26

## Objective and phase

Build iLitrato, a self-service couple photo booth app for iPhone, iPad, and Android phones/tablets. The current phase is the guest-facing flow with live camera capture (`expo-camera`), direct strip editing, hidden Operator Mode, and live Supabase 7-day QR digital delivery. Printer hardware integration, local persistence, and scheduled 7-day cloud cleanup remain pending.

## Current flow

- Home leads into Step 1: choose a photo layout.
- Step 2 prompts directly for camera access (`CameraView`, front/back flip, countdown, and retake controls with "Let’s try that once again."); sample-preview fallback was removed so guests always capture live photos.
- Step 3 lets guests choose a frame compatible with the selected layout (including frames published from Operator Mode), tap slots directly on the pinned live strip preview, pinch-to-zoom (`100%–200%`) and drag-to-reposition photos in place, and retake individual shots.
- Step 4 captures an offscreen `highRes` keepsake PNG (`react-native-view-shot`, `html2canvas-pro` on web), automatically prints on web when `autoPrintEnabled` is on (`src/lib/print.ts`, compatible with Chrome `--kiosk --kiosk-printing`), uploads the PNG to Supabase (`create-delivery` Edge Function → private `keepsakes` bucket + `public.deliveries` table), and renders a scannable QR code (`react-native-qrcode-svg`) that redirects (`302`) to a 120-second signed download URL (`download-delivery`). Guest view shows a simple print status without retry/demo buttons, while Operator Mode (`src/app/operator.tsx`) manages `autoPrintEnabled` and test prints.
- Finish returns to Home (`dismissTo('/')` with `replace('/')` fallback) and clears the session when Home regains focus; `useFocusEffect` route guards prevent background screens in the stack from redirecting back to Step 2.
- Hidden Operator Mode: 2.5-second long-press on the `iLitrato` Home logo opens a 4-digit PIN gate (`OperatorModal` with 5-attempt / 30s lockout) leading to `/operator` (`OperatorScreen`) for browsing/filtering frames, importing custom artwork, toggling Guest Mode visibility, and editing booth settings.

Layout choices include a three-photo vertical strip, single keepsake, two-photo postcard, and four-photo grid. The compact grid previews render as a consistent 2×2 arrangement.

## Completed

- Responsive screens for Home, layout selection, capture, editing/review, delivery, and full-screen Operator Mode.
- Shared in-memory session state (`GuestSessionProvider`) for chosen layout/frame, captured photo URIs, retakes, adjustments, composed PNG URI, QR delivery state, custom frames, `autoPrintEnabled`, and Operator PIN lockout (with unused mock/demo actions removed and `isSafeMediaUri` / length validation added).
- Live camera integration with `expo-camera` (`CameraView`, `useCameraPermissions`, `takePictureAsync`, `app.json` plugin config), automatic permission prompt, front/back camera toggle, permission-denied UI states, and narrow-phone camera stage centering fix.
- Warning before changing layouts after photos have been captured.
- Real-time strip preview & direct editing in Step 3: pinned live preview on phones/portrait tablets, percentage-based crop/pan (`getCropStyle`, `100%–200%` zoom), direct drag-to-pan and pinch-to-zoom on `FramePreview` slots, and removal of the redundant thumbnail row and nudge D-pad.
- Hidden Operator Mode (Approach 1): 2.5-second long-press on the `iLitrato` logo on Home opens an auto-closing 4-digit PIN gate (`OperatorModal`) that unlocks `/operator` (`src/app/operator.tsx`) with visual frame previews (2-column compact grid on mobile), layout/status filtering, custom frame artwork import (`expo-image-picker`), Guest Mode publishing toggles, booth settings, and "Lock to Guest Mode".
- Real keepsake composition & live 7-day QR delivery pipeline: `highRes` offscreen `FramePreview` capture (`react-native-view-shot` + `html2canvas-pro` for web), `react-native-qrcode-svg` scannable QR rendering, `src/lib/supabase.ts` (`normalizeSupabaseOrigin`), `src/lib/delivery.ts` upload client, `supabase/schema.sql`, and Supabase Edge Functions (`create-delivery`, `download-delivery`).
- Security hardening & refactoring: `MAX_PIN_ATTEMPTS = 5` / 30s PIN cooldown, 20s upload `AbortController` timeout, `https://` delivery URL validation (`isValidDeliveryUrl`), `isSafeMediaUri` & length bounds on captures/frames/labels, `vercel.json` web security headers (`nosniff`, `DENY`, `no-referrer`, `Permissions-Policy`), Edge Function magic-byte image validation (PNG/JPEG/WEBP), `X-Content-Type-Options: nosniff` & `Referrer-Policy: no-referrer` headers, safe server error logging, and shared `DEMO_FRAME_THEME_OPTIONS`.
- Web printing & Kiosk Mode support: `src/lib/print.ts` (`4×6` / `6×4` print HTML + hidden iframe print in `delivery.tsx`), static web export (`app.json` `"output": "static"`), guest-friendly print status in `delivery.tsx`, and `autoPrintEnabled` toggle, test print, fullscreen toggle, and Kiosk Lock / Device Exit instructions (including Windows Assigned Access) in `src/app/operator.tsx`.
- Codebase cleanup, ESLint (`eslint.config.js`), Jest + React Native Testing Library (`jest-expo`), `README.md` `## Overview`, and `AGENTS.md` `## Development Standards`.

## In progress and pending

- Redeploy the latest hardened `create-delivery` and `download-delivery` Edge Functions to Supabase when ready.
- Implement scheduled 7-day cloud cleanup (`pg_cron` or daily Edge Function) to delete expired files from the `keepsakes` bucket and set `deleted_at` in `public.deliveries`.
- Implement local on-device persistence (`AsyncStorage` / `expo-sqlite` + `expo-file-system`) so imported custom frames, Operator PIN, event label, and an offline QR upload retry queue survive app restarts, plus temporary capture-file cleanup between sessions.
- Pair Operator Mode with iPad Guided Access / Android Screen Pinning for OS-level kiosk lock, and evaluate optional NFC card tap-to-unlock once target tablet hardware is confirmed.
- Select candidate iPad/Android tablet models and a photo printer, then implement the native printer adapter and real print job handling.
- Test live camera capture, direct strip editing, QR export, and full guest flow on iOS (pending client device access) and target tablets.
- Confirm with client whether custom photo filters are needed in Step 3.

## Necessary data and configuration

- **Local / Build Environment Variables (`.env.local`, ignored by Git; also required in EAS Build secrets for production):**
  - `EXPO_PUBLIC_SUPABASE_URL` — Supabase project root origin (`https://<project-ref>.supabase.co`, normalized by `normalizeSupabaseOrigin`).
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY` — Supabase public `anon` / publishable key (never use `service_role` in the mobile app).
- **Supabase Cloud Resources (already provisioned in dev project):**
  - **Storage bucket:** `keepsakes` with **Public bucket OFF** and **Object versioning OFF**.
  - **PostgreSQL table:** `public.deliveries` (`id`, `token_hash`, `storage_path`, `layout`, `created_at`, `expires_at`, `deleted_at`), RLS enabled, `GRANT ALL TO service_role`, and `deliveries_expires_at_idx` index (`supabase/schema.sql`).
  - **Edge Functions:** `create-delivery` and `download-delivery` deployed with **Verify JWT OFF** and entrypoint `index.ts` (using Supabase's server-side `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`).
- **Pending Client & Hardware Data (needed before production):**
  - Candidate tablet hardware models (iPadOS / Android) and target photo printer make/model, SDK, and connection method.
  - Production frame artwork assets, event branding copy, and filter requirements (if any).
  - Approved local temporary-file retention/cleanup policy and production Supabase project/domain for client handoff.

## Known issues and blockers

- Booth printer integration is still simulated; printer model and SDK remain undecided.
- Operator settings (`operatorPin`, `eventLabel`) and `customFrames` are currently in-memory only and reset on app reload/restart.
- 7-day automatic cloud deletion (`pg_cron` / scheduled cleanup) is not yet deployed.
- iOS device testing is pending client device access.

## Technical decisions

- Shared React Native + TypeScript app using Expo SDK 58 and Expo Router.
- Guest flow state is held in React context in memory; local persistence (`AsyncStorage` / `expo-file-system`) is planned next for operator settings, custom frames, and offline upload queuing.
- Camera capture uses `expo-camera` (`CameraView` + `useCameraPermissions` + `takePictureAsync`) and stores captured photo URIs alongside sample fallback indices.
- **Database & QR delivery:** Uses Supabase PostgreSQL + private `keepsakes` Storage + Edge Functions (`create-delivery`, `download-delivery`) with SHA-256 hashed 256-bit tokens, magic-byte validation, 120s signed URLs, and `302` direct download redirects.
- Route guards in `camera.tsx`, `review.tsx`, `delivery.tsx`, and `operator.tsx` use `useFocusEffect` so unfocused screens in the navigation stack do not redirect when Home clears the session.
- **Operator / Admin Mode (Approach 1):** Operator controls live inside the mobile app behind a hidden 2.5-second long-press on the `iLitrato` Home logo + 4-digit Operator PIN (`OperatorModal` → `/operator`), rather than visible Admin/Guest tabs or a web-only lock.
- **Direct strip editing:** Cropping uses percentage-based positioning (`getCropStyle`) with `100%–200%` zoom and bounded `[-1, 1]` pan offsets so previews match identically across all screen sizes without exposing slot edges.
- Fraunces is used for display text, Proza Libre for interface text, and Chivo Mono for small labels.

## Latest validation

- `npm.cmd test`: 4 passed suites, 21 passed tests (after unused demo cleanup & `vercel.json` security hardening).
- `npx.cmd tsc --noEmit`: passed with exit code `0` (after unused demo cleanup & `vercel.json` security hardening).
- `npx.cmd expo lint`: passed with exit code `0` (after unused demo cleanup & `vercel.json` security hardening).
- User verified live camera on web and Android phone, and verified live Supabase QR upload (via `XMLHttpRequest` on native) and phone download.

## Next recommended task

Implement local persistence (`AsyncStorage` / `expo-file-system`) for imported custom frames, Operator PIN, and booth settings so they survive app restarts, and deploy the scheduled 7-day Supabase cleanup job for expired `keepsakes` files.

## Relevant files

- `src/app/index.tsx` - Home screen, starts a session, clears the prior session on focus, and hosts the hidden long-press Operator trigger.
- `src/app/templates.tsx` - Step 1 layout selection and layout-change confirmation.
- `src/app/camera.tsx` - Step 2 live camera capture (`CameraView`), automatic permission prompt, countdown, layout preview, and retake.
- `src/app/review.tsx` - Step 3 compatible frame selection, pinned live preview, and direct pinch/drag editing.
- `src/app/delivery.tsx` - Step 4 `highRes` keepsake export, Supabase upload, scannable QR code, and finish navigation.
- `src/app/operator.tsx` - Full-screen Operator Mode dashboard for frame filtering, visual previews, custom frame import/publishing, and booth settings.
- `src/components/operator-modal.tsx` - Hidden 4-digit Operator PIN gate with brute-force lockout triggered from Home.
- `src/components/frame-preview.tsx` - Shared layout/frame rendering with direct drag/pinch editing and `highRes` export mode.
- `src/state/guest-session.tsx` - Shared in-memory session state, operator PIN lockout, custom frames, and reset behavior.
- `src/data/demo-templates.ts` - Layouts, frame compatibility, `DEMO_FRAME_THEME_OPTIONS`, `getCropStyle`, and `getShotImageSource`.
- `src/lib/supabase.ts`, `src/lib/delivery.ts`, `src/lib/print.ts` - Supabase origin normalization/upload service, URL validation, and web print service.
- `supabase/schema.sql`, `supabase/functions/create-delivery/`, `supabase/functions/download-delivery/` - Database schema and 7-day QR delivery Edge Functions.
- `src/app/_layout.tsx`, `app.json` - Font loading, navigation stack, camera/image-picker plugin config, and app identity.
- `__tests__/demo-templates-test.ts`, `__tests__/guest-session-test.tsx`, `__tests__/supabase-test.ts`, `__tests__/print-test.ts` - Unit tests for template helpers, session/operator state, delivery URL validation, and print service.
- `eslint.config.js`, `vercel.json`, `AGENTS.md`, `README.md` - Linting config, Vercel static hosting & security headers, development standards, and project overview.
- `assets/images/demo/` - Bundled sample photos.
- `couple-photo-booth-updated-markdown-specs/` - Temporary product and technical planning references.
