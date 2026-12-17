# Couple Photo Booth — Test Plan

**Status:** Proposed; no implementation or test execution claimed  
**Last updated:** 2026-12-15

## 1. Test strategy

Test the product across both target platforms from the beginning. Prioritize hardware proof-of-concept, cross-platform composition consistency, offline resilience, printing, secure digital delivery, and seven-day deletion.

## 2. Platform matrix

| Test target | iPadOS | Android |
|---|---|---|
| Supported device/OS | To be selected | To be selected |
| Camera preview/capture | Required | Required |
| Photo composition | Required | Required |
| Local persistence | Required | Required |
| Offline session | Required | Required |
| Printer integration | Actual printer required | Actual printer required |
| Upload retry | Required | Required |
| QR display | Required | Required |

Do not claim compatibility with all iPads or Android devices. Publish a tested device/OS support list after validation.

## 3. Unit tests

- Template schema validation.
- Slot geometry and bounds.
- Crop and fitting calculations.
- Template version selection.
- Session state transitions.
- Upload queue state transitions.
- Idempotency key generation/handling.
- Delivery expiry calculations.
- Download token validation logic.
- Print option validation.

## 4. Integration tests

- Local database persistence across app restart.
- Filesystem queue recovery.
- Camera capture to composition pipeline.
- Composition output dimensions and format.
- Printer adapter against vendor test environment or hardware.
- Upload to private storage.
- Backend delivery creation and token verification.
- Scheduled expiration and deletion.
- Owner authorization and data isolation.

## 5. End-to-end scenarios

### Customer workflow
- Start session, select template, capture all photos, retake one, adjust crop, preview, and complete.
- Verify session reset does not reveal previous customer's content.

### Offline workflow
- Disable internet before starting.
- Capture and compose with cached template.
- Print locally if supported.
- Verify upload remains queued.
- Restore internet and verify successful upload and QR availability.

### Printer failure
- Printer disconnected before print.
- Printer disconnects during job.
- Printer reports failure.
- Retry after recovery.
- Confirm final image remains intact and duplicate printing is controlled.

### Digital delivery
- Successful upload produces a working QR.
- QR opens on a separate phone using mobile data.
- Invalid token is rejected.
- Expired token is rejected.
- Upload interruption does not create duplicate delivery records.
- QR is never displayed before backend availability confirmation.

### Retention
- Test link access before expiry.
- Test rejection at/after expiry.
- Test cloud object deletion.
- Simulate cleanup failure and retry.
- Verify no public storage access remains after expiration.
- Verify backup/versioning configuration does not violate the seven-day policy.

### Authorization and privacy
- Unauthenticated owner actions are denied.
- Owner cannot access another owner's templates or booths.
- Customer token cannot access unrelated files.
- Arbitrary storage paths are rejected.
- Raw tokens and secrets are absent from logs.

## 6. Manual hardware validation

Use the actual intended tablets and printer. Verify camera behavior, image output, print quality, connection stability, error handling, and offline printing. Simulator/emulator success is not sufficient evidence for hardware compatibility.

## 7. Evidence reporting

For each check record:
- Test name and platform/device.
- Exact command or manual steps.
- Expected result.
- Actual result.
- Pass/fail/not run.
- Relevant limitation or issue.

Do not report a test as passed unless it was actually executed and evidence is available.
