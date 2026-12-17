# Couple Photo Booth — Architecture

**Status:** Proposed architecture; validate hardware before implementation  
**Last updated:** 2026-12-15

## 1. Architecture decision

Use **React Native + TypeScript for one shared booth application targeting iPadOS and Android from the first release**.

Use native **Swift modules on iPadOS** and **Kotlin modules on Android only where required** for platform-specific hardware or SDK integration. Do not build two independent full applications unless a hardware proof-of-concept demonstrates that the shared approach is unsuitable.

### Proposed stack

| Area | Proposed technology | Status |
|---|---|---|
| Booth application | React Native + TypeScript | Selected direction |
| App tooling | Expo development builds / prebuild where useful | Proposed; verify native SDK fit |
| Native integrations | Swift (iPadOS), Kotlin (Android) | As required |
| Photo composition | React Native Skia | Proposed; benchmark output quality/performance |
| Local database | SQLite | Proposed |
| Local files | Platform app filesystem | Required capability |
| Template dashboard | React + Vite + TypeScript | Proposed |
| Cloud backend | Supabase services / server-side functions | Candidate; evaluate |
| Database | PostgreSQL | Proposed |
| Object storage | Private object storage | Required; provider/cost to validate |
| Tests | Jest or Vitest, React Native Testing Library, Playwright for dashboard | Proposed |
| Source control | Git + GitHub | Proposed |

The use of Expo must not constrain required native integrations. Expo Go is not the target for final hardware testing; use development builds and native project configuration as required.

## 2. System components

### A. Booth application (React Native)
Owns the customer session, camera flow, template selection, local rendering, local session state, offline queue, print requests, and QR presentation.

### B. Native platform adapters
Small platform-specific modules expose consistent TypeScript interfaces while calling the actual native camera/printer/filesystem APIs or vendor SDKs.

- iPadOS implementation: Swift.
- Android implementation: Kotlin.
- Native code is limited to platform-specific requirements; business workflow remains shared where practical.

### C. Owner template dashboard
A browser-based React application for artwork upload, slot configuration, preview, validation, and publishing.

### D. Cloud backend
Owns authentication for owners, template metadata, delivery records, upload authorization, download authorization, expiration, and cleanup. The client must not be trusted to enforce access or retention.

### E. Private object storage
Stores template assets and finished digital photo files. Customer photos must not be publicly readable by guessing a storage path.

## 3. Key boundaries

- The booth must be able to capture and compose without cloud access.
- The dashboard must not directly write to the booth's local database.
- The booth must not receive unrestricted database credentials.
- Customer download access must go through a server-authorized delivery flow.
- Printer vendor APIs must be hidden behind a platform adapter.
- Template format must be platform-neutral and versioned.
- Cloud retention is enforced server-side, not by a tablet timer.

## 4. Shared TypeScript contracts

Illustrative printer boundary:

```ts
interface PrinterAdapter {
  connect(): Promise<PrinterConnectionResult>;
  getStatus(): Promise<PrinterStatus>;
  print(
    imageUri: string,
    options: PrintOptions
  ): Promise<PrintResult>;
}
```

Provide separate implementations behind the same interface. Do not assume every printer supports all methods or detailed status reporting; capability detection must reflect the actual SDK.

Illustrative upload boundary:

```ts
interface DeliveryUploadService {
  enqueue(sessionId: string, localImageUri: string): Promise<void>;
  retryPending(): Promise<void>;
  getStatus(sessionId: string): Promise<DeliveryStatus>;
}
```

## 5. Data flow

### Template publishing
Dashboard -> authenticated backend -> private template asset storage + versioned metadata -> booth synchronization/import -> local template cache.

### Capture and composition
Camera -> local capture files -> slot/crop mapping -> composition renderer -> high-resolution final image -> local session record.

### Printing
Final image -> shared print service -> platform printer adapter -> native/vendor SDK -> print result/status -> local job record.

### Digital delivery
Final image -> local upload queue -> authenticated upload flow -> private object storage -> backend delivery record -> secure download token/link -> QR displayed by booth.

### Expiration
Scheduled server-side process -> find expired delivery records -> disable link/token -> delete associated cloud object -> record cleanup outcome. The process must be idempotent and retry failures.

## 6. Offline-first behavior

Must work offline:
- Start and complete a capture session.
- Use previously synchronized templates.
- Capture, retake, crop, and compose.
- Print if the selected printer supports local/offline printing.
- Preserve final output and queue digital upload.

Requires internet:
- First-time template download or cloud synchronization.
- Uploading the final digital image.
- Creating/confirming the customer download link.
- Customer downloading from the cloud.

Do not show a QR code while upload is pending or failed. Show a clear operational state instead.

## 7. Failure handling

- Camera permission denied: explain and provide a recoverable route; do not silently start a broken session.
- Camera unavailable: block capture and show an operator-facing diagnostic.
- Local storage low/full: prevent starting or continuing a session if the output cannot be safely preserved.
- Printer unavailable: preserve the final image, report print failure, and allow an authorized retry without duplicate unintended prints.
- Upload interrupted: retain local file and retry with backoff; use idempotency to avoid duplicate delivery records.
- QR/link creation failure: do not display a misleading QR; retain upload state and retry.
- Cleanup failure: retry server-side and alert/record operational failure; never silently claim deletion succeeded.

## 8. Hardware proof-of-concept gate

Before committing to the complete implementation, test on at least one intended iPad and one intended Android tablet with the actual candidate printer:

1. Camera permission, preview, capture, and retake.
2. Render the same template composition and compare output.
3. Connect and print through the intended printer SDK/connection.
4. Observe success, failure, disconnect, and status behavior.
5. Repeat capture and local printing with internet disabled.
6. Confirm native SDK licensing, supported OS versions, and distribution requirements.

If the printer requires native integration, implement Swift/Kotlin adapters. If the vendor SDK cannot be integrated reliably with React Native, reassess the mobile architecture before substantial product coding.

## 9. Deployment and operations

- Keep development, staging, and production environments separate.
- Store secrets only in approved environment/secret management systems.
- Use database migrations for schema changes.
- Restrict storage access and backend service credentials.
- Monitor upload failures, print failures where observable, and cleanup failures.
- Establish backup and restore expectations for metadata and template assets.
- Customer photo retention remains seven days; backups and provider-level object versioning must be configured so deleted customer photos are not unintentionally retained beyond the stated policy. Confirm provider behavior before launch.
