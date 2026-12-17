# Development Status

**Last reviewed:** 2026-12-18

## Objective and phase

Build iLitrato, a self-service couple photo booth app for iPhone, iPad, and Android phones/tablets. The current phase is the guest-facing UI/UX demo flow. The operator app is planned after the user app.

## Current flow

- Home leads into Step 1: choose a photo layout.
- Step 2 simulates capture with a countdown, a larger preview matching the chosen layout, and retake controls.
- Step 3 lets guests choose a frame compatible with the selected layout, adjust photos, and retake.
- Step 4 previews the keepsake and simulates print/upload status and QR delivery.
- Finish returns to Home, then clears the session when Home regains focus; the user confirmed it no longer returns to Step 2.

Layout choices include a three-photo vertical strip, single keepsake, two-photo postcard, and four-photo grid. The compact grid previews render as a consistent 2×2 arrangement. Photos and frames are local demo content; the app does not access a camera or real delivery services.

## Completed

- Responsive screens for Home, layout selection, capture, editing/review, delivery, and completion.
- Shared in-memory session state for chosen layout/frame, sample captures, retakes, adjustments, and simulated delivery status.
- Warning before changing layouts after photos have been captured.
- Four bundled sample photos cycle through mock captures.
- iLitrato branding, launcher/splash assets, and Google Fonts (Fraunces, Proza Libre, Chivo Mono).
- Tablet rotation and adaptive phone/tablet layouts.
- The Stitch design-reference folder has been removed; the current app UI is the implementation source of truth. The Markdown product specs remain temporary planning references and are intended for removal when no longer needed.

## In progress and pending

- Review visual balance and navigation on target iPhone, iPad, and Android phone/tablet sizes.
- Confirm a fresh session starts with the intended default layout and no previous captures after returning Home.
- Select candidate iPad/Android tablet models and a printer before hardware integration.
- Implement real camera access and high-resolution composition after the UI is accepted and device constraints are known.
- Implement local persistence/temporary-file cleanup, printing, upload/retry, server-confirmed QR delivery, and seven-day expiration/deletion.
- Resolve product and technical decisions in the planning specs, including hardware, printer SDK, storage, and backend.

## Known issues and blockers

- No production templates, user-provided photos, real camera, printer integration, backend, or scannable QR are connected.
- Device models, printer compatibility, backend/storage provider, and temporary-file cleanup policy remain undecided.

## Technical decisions

- Shared React Native + TypeScript app using Expo SDK 58 and Expo Router.
- Guest flow state is held in React context in memory; no session persistence is implemented.
- Layout shapes/counts are defined separately from compatible frame designs. The three-photo strip remains three photos; the four-photo grid is a separate choice.
- Layout/frame artwork uses configurable photo slots and local sample images.
- Printing and QR delivery are MVP requirements; digital links and cloud images are planned to expire after seven days.
- Fraunces is used for display text, Proza Libre for interface text, and Chivo Mono for small labels.

## Latest validation

- `npx.cmd tsc --noEmit` passed after the latest navigation update.
- `npx.cmd expo export --platform web` passed after the latest navigation update.
- User confirmed the finish action returns to Home instead of Step 2.
- `npx.cmd expo lint` cannot complete: no ESLint configuration exists and automatic setup failed with a network `EACCES` error.
- No automated tests or native device checks have been run.

## Next recommended task

Review the full guest flow on target iPhone, iPad, and Android phone/tablet sizes, then confirm a new session starts with fresh capture state. After UI acceptance, move to the camera/composition/printing proof-of-concept once candidate devices and a printer are selected.

## Relevant files

- `src/app/index.tsx` - Home screen, starts a session, and clears the prior session when Home regains focus.
- `src/app/templates.tsx` - Step 1 layout selection and layout-change confirmation.
- `src/app/camera.tsx` - Step 2 sample capture, countdown, layout preview, and retake.
- `src/app/review.tsx` - Step 3 compatible frame selection, edits, and retakes.
- `src/app/delivery.tsx` - Step 4 preview/status and finish navigation.
- `src/app/complete.tsx` - Completion screen route; currently not part of the finish button path.
- `src/state/guest-session.tsx` - Shared in-memory demo state and reset behavior.
- `src/data/demo-templates.ts` - Layouts, frame compatibility, and demo photo assets.
- `src/components/frame-preview.tsx` - Shared layout/frame rendering used across screens.
- `src/app/_layout.tsx`, `app.json` - Font loading, navigation stack, app identity, and launch configuration.
- `assets/images/demo/` - Bundled sample photos.
- `couple-photo-booth-updated-markdown-specs/` - Temporary product and technical planning references.
