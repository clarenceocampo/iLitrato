# Couple Photo Booth — Data Model (Draft)

**Status:** Conceptual; not a finalized migration  
**Last updated:** 2026-12-15

## 1. Design principles

- PostgreSQL stores structured records and relationships, not photo binaries.
- Photo and artwork files live in private object storage.
- Customer sessions should not require customer accounts.
- Owner/admin access is authenticated and authorized server-side.
- Use opaque identifiers; do not expose sequential IDs as download secrets.
- Store timestamps in UTC.
- Retention and deletion are enforced by backend processes.
- Avoid storing unnecessary customer personal information.

## 2. Proposed entities

### `owners`
Owner/admin profile associated with the authentication provider's user ID.

Potential fields:
- `id` (UUID; references auth identity)
- `display_name` (optional)
- `created_at`

### `booths`
Registered booth/device records.

Potential fields:
- `id` (UUID)
- `owner_id`
- `device_label`
- `platform` (`ios` or `android`)
- `app_version`
- `last_seen_at`
- `created_at`

Device registration and offline identity need further design.

### `templates`
Template metadata and publication state.

Potential fields:
- `id` (UUID)
- `owner_id`
- `name`
- `description` (optional)
- `version`
- `canvas_width`
- `canvas_height`
- `artwork_object_key`
- `slot_configuration` (validated JSON or normalized child table)
- `status` (`draft`, `published`, `archived`)
- `created_at`
- `updated_at`
- `published_at`

### `sessions`
A booth customer session.

Potential fields:
- `id` (UUID)
- `booth_id`
- `template_id`
- `template_version`
- `status`
- `started_at`
- `completed_at`
- `created_at`

Do not store customer identity unless a later approved requirement makes it necessary.

### `print_jobs`
Tracks requested print operations.

Potential fields:
- `id` (UUID)
- `session_id`
- `status` (`queued`, `printing`, `succeeded`, `failed`, `unknown`)
- `printer_identifier` (non-secret device reference)
- `options` (validated JSON)
- `attempt_count`
- `last_error_code` (sanitized)
- `created_at`
- `updated_at`

Print job records may be local-first and synchronized later. The cloud record is not required for offline printing.

### `deliveries`
Tracks the digital copy and its customer link.

Potential fields:
- `id` (UUID)
- `session_id`
- `storage_object_key`
- `token_hash` (never store the raw bearer token)
- `status` (`pending_upload`, `available`, `expired`, `deletion_pending`, `deleted`, `failed`)
- `created_at`
- `available_at`
- `expires_at`
- `deleted_at`
- `last_cleanup_error` (sanitized, optional)

The raw download token is generated securely and shown only as part of the customer link. Store a cryptographic hash for lookup/verification.

## 3. Relationships

- One owner can own multiple booths and templates.
- One booth can have many sessions.
- One session uses one published template version.
- One session may have zero or more print jobs.
- One session has at most the approved number of digital delivery records; initial design should assume one final composition unless the product owner approves individual-photo delivery.

## 4. Retention

- `expires_at` is set by the backend when the delivery becomes available.
- The link must be rejected at or after `expires_at`, even if physical deletion is delayed.
- A scheduled cleanup deletes the storage object and marks the record deleted.
- Cleanup must be idempotent and retryable.
- Operational logs must not contain raw download tokens or photo contents.
- The seven-day policy applies to cloud customer delivery files. Local temporary-file retention is a separate unresolved policy.

## 5. Security and integrity

- Enable row-level security where supported and appropriate.
- Owner records must be scoped to the authenticated owner.
- Customer download must use a narrowly scoped server-side check, not public bucket access.
- Validate every object key against the delivery record; do not accept arbitrary storage paths from the customer.
- Use database constraints for valid states and foreign keys.
- Use transactions for state changes that must remain consistent.
- Do not expose service-role credentials in either client application.

## 6. Decisions still required

- Whether template slot data is stored as JSON or normalized slot rows.
- Device registration and owner-to-booth authorization model.
- Whether customer can download multiple times within seven days.
- Whether owners can resend links.
- Whether original individual captures are retained or delivered.
- How local/offline session records reconcile with cloud records.
- Backup/versioning behavior needed to uphold seven-day deletion.
