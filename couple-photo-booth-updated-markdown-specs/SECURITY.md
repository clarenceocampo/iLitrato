# Couple Photo Booth — Security and Privacy Requirements

**Status:** Baseline requirements; detailed threat model pending  
**Last updated:** 2026-12-15

## 1. Principles

- Privacy and security are foundational requirements.
- Collect the minimum customer data necessary.
- No customer account is required for initial download.
- No public gallery.
- No facial recognition or biometric identification.
- Customer photos must not be accessible through guessable paths.
- Cloud deletion and link expiration must be enforced server-side.

## 2. Identity and authorization

- Owner/admin actions require authentication.
- Enforce owner-to-template/booth authorization on the backend.
- Never rely on hiding dashboard controls as authorization.
- Do not place service-role keys or privileged backend credentials in mobile or browser clients.
- Customer download authorization is narrowly scoped to a delivery token and its expiration.
- Use least privilege for storage and backend operations.

## 3. Photo and file handling

- Store customer photos in private storage.
- Validate file type, size, dimensions, and content as appropriate.
- Generate object keys server-side; do not accept arbitrary customer-supplied storage paths.
- Restrict upload size and content types.
- Avoid placing personal information in filenames or object keys.
- Use secure transport.
- Prevent one booth session from reading another session's local files.
- Clear customer-facing screens and temporary state between sessions.

## 4. QR and download links

- QR contains a secure URL, not the photo bytes.
- Use a high-entropy, unguessable token.
- Store token hashes where feasible.
- Never log raw tokens.
- Enforce expiry on every download request.
- Rate-limit token checks and downloads.
- Return a generic unavailable/expired state.
- Treat the link as a bearer credential: anyone with the link can access the image until it expires.

## 5. Retention and deletion

- Cloud delivery file and link expire after seven days.
- A server-side scheduled process performs deletion.
- Download authorization stops at expiry even if deletion is delayed.
- Cleanup failures must be observable and retried.
- Verify object versioning, backups, replicas, and provider retention behavior.
- Local tablet temporary files have a separate policy still to be defined; do not assume the cloud seven-day rule automatically defines local retention.

## 6. Offline device security

- Keep local customer files within the app's private storage area.
- Protect session records and queued uploads from cross-session access.
- Avoid storing unnecessary credentials or long-lived secrets on the tablet.
- Define device-loss and operator-reset procedures.
- Clear previews, session state, and temporary customer content after the approved local cleanup condition.
- Do not claim that app sandboxing alone protects against a compromised or rooted device.

## 7. Logging and monitoring

- Do not log photo contents, raw QR tokens, passwords, access tokens, or secrets.
- Use sanitized error codes and correlation IDs.
- Monitor repeated upload failures and deletion failures.
- Restrict operational log access and retention.
- Keep staging test photos synthetic; do not use real customer photos in development or AI handoffs without explicit authorization.

## 8. Owner responsibilities and approvals

The owner controls real credentials, environment variables, production access, database provisioning, destructive migrations, and deployment approvals. AI agents must not request or expose secret values.
