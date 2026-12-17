# Couple Photo Booth — Project Status

**Last updated:** 2026-12-15  
**Current phase:** Product definition and architecture planning  
**Implementation status:** Not started / not verified

## Confirmed product decisions

- Portable, self-service couple photo booth.
- Both iPadOS and Android from initial release.
- React Native + TypeScript is the selected direction for the shared booth application.
- Swift and Kotlin may be used for platform-specific native hardware modules when necessary.
- Physical printing and digital QR delivery are both MVP requirements.
- Template creation uses Option A: external background artwork + configurable photo slots.
- Customer digital link and cloud photo are retained for seven days, then expire and are automatically deleted.
- Customer does not need an account or booth Wi-Fi to download.
- Capture and composition should work offline; uploads are queued until connectivity returns.

## Proposed architecture (not all finalized)

- Booth: React Native + TypeScript, Expo development builds subject to native SDK compatibility.
- Composition: React Native Skia candidate.
- Local persistence: SQLite + app-private filesystem.
- Owner dashboard: React + Vite + TypeScript.
- Backend/database: Supabase candidate + PostgreSQL.
- Storage: private object storage, provider to be selected.
- Printing: shared TypeScript adapter with Swift/Kotlin implementations as required.

## Not yet verified

- Printer compatibility on both platforms.
- Camera and composition performance on actual target tablets.
- React Native integration path for the selected printer SDK.
- Cloud provider costs and seven-day deletion behavior.
- Template synchronization/import method.
- Supported device and OS matrix.

## Next milestone

**Hardware and rendering proof-of-concept**

1. Select at least one candidate iPad and Android tablet.
2. Identify a candidate printer model and obtain its official SDK documentation.
3. Build a minimal React Native test app for camera capture.
4. Render one template with multiple photo slots.
5. Print the same composition on both platforms.
6. Repeat local capture/composition/printing with internet disabled.
7. Record results and decide whether the proposed shared architecture remains suitable.

## Open decisions

See the Open Decisions sections in `PROJECT_SPEC.md`, `PRINTING_SPEC.md`, and `DIGITAL_DELIVERY_SPEC.md`.

## Change control

Any change to confirmed product requirements, seven-day retention, cross-platform launch, or template Option A requires explicit owner approval. Proposed technology choices may be refined after proof-of-concept evidence.
