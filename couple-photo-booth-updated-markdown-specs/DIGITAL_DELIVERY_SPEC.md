# Couple Photo Booth — Digital Delivery Specification

**Status:** Requirements confirmed; provider and implementation unresolved  
**Last updated:** 2026-12-15

## 1. Product requirement

Every session that selects digital delivery must make the finished photo available through a unique QR code. Customers scan it using their own phone and can download from anywhere with internet access. They do not need to join booth Wi-Fi.

The QR code must not be displayed until the uploaded photo is confirmed available.

## 2. Customer experience

1. Booth renders the final high-resolution composition.
2. Booth queues the local file for upload.
3. Backend authorizes and records the upload.
4. File is uploaded to private object storage.
5. Backend verifies availability and creates/activates a delivery record.
6. Backend issues a secure, unique, unguessable download URL.
7. Booth displays a QR code containing that URL.
8. Customer opens a mobile-friendly page and downloads the image.
9. Link expires after seven days; cloud file is automatically deleted.

## 3. Offline and retry behavior

- Capture and composition must not require internet.
- If offline, preserve the final image locally and queue the upload.
- Retry uploads after connectivity returns, using bounded backoff.
- Use idempotency so retries do not create duplicate delivery records.
- Do not show a QR code for pending or failed uploads.
- Show a clear pending/error state to the operator.
- Do not delete the local final image until the defined local cleanup condition is met. The local cleanup policy is not yet decided.

## 4. Link and file security

- Use cryptographically secure random tokens with sufficient entropy.
- Store only a token hash where feasible; never log the raw token.
- Keep the storage bucket private.
- The download endpoint must check token validity and expiration server-side.
- A QR code is a bearer credential: anyone possessing the active link may access the photo. Explain this limitation in product/privacy information.
- Do not expose raw storage object keys as public URLs.
- Apply rate limits and safe response headers.
- Do not require a customer account for initial delivery.

## 5. Seven-day retention

Confirmed policy:
- Download link validity: seven days.
- Cloud-stored digital photo availability: seven days.
- At expiration, reject the link and automatically delete the associated cloud file.
- Enforcement must run server-side and must not depend on the tablet being online or powered on.

Recommended lifecycle:
- `pending_upload`
- `available`
- `expired`
- `deletion_pending`
- `deleted`
- `failed`

Set `expires_at` from the backend when delivery becomes available. At or after that timestamp, download authorization must fail even if physical deletion has not yet completed.

A scheduled cleanup worker must:
- Find expired records.
- Disable/reject their links.
- Delete the corresponding object.
- Record success/failure.
- Retry transient deletion failures.
- Be idempotent.

The system must be configured so object versioning, backups, or provider retention do not silently preserve customer photo copies beyond the stated policy. Confirm provider behavior before launch.

## 6. Download page

MVP:
- Mobile-friendly layout.
- Clear photo preview where appropriate.
- Download action.
- Expired/unavailable state.
- Generic error state that does not reveal whether another person's token exists.

## 7. Open decisions

- Final composition only, or final composition plus individual original captures?
- Are repeated downloads allowed during the seven-day period?
- Can the owner resend the link?
- Can an upload remain queued on the tablet after an event, and for how long?
- Should the customer download page show branding or event details?
- Which storage provider and region meet cost, privacy, and deletion requirements?
