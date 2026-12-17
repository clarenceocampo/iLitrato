# Couple Photo Booth — Project Specification

**Status:** Planning / architecture proposed  
**Last updated:** 2026-12-15  
**Product:** Portable, self-service couple photo booth

## 1. Product summary

A portable photo booth that lets a couple use a tablet to select a designed photo template, capture and retake photos, preview a finished composition, print it, and receive a digital copy through a unique QR code.

The booth must support **both iPadOS and Android from the first release**. The customer-facing booth experience should be shared across platforms wherever practical.

## 2. Confirmed product decisions

- Portable, self-service booth.
- iPadOS and Android support from initial release.
- Physical printing is required for the initial product.
- Digital photo delivery by unique QR code is required for the initial product.
- Physical and digital delivery are both available for the same session.
- Customers can scan the QR code using their own phone and download from anywhere; they do not need to connect to booth Wi-Fi.
- Templates are designed externally on a computer using tools such as Canva, Photoshop, or Figma.
- **Template approach: Option A — Background Artwork + Configurable Photo Slots.**
  - Owner uploads PNG/JPG artwork.
  - Owner configures photo-slot positions, dimensions, rotation, and crop/fitting behavior.
  - The booth places captured photos into those slots.
  - A full graphic editor is not part of the MVP.
- A digital download link and its cloud-stored photo are retained for **7 days**. After that, the link expires and the cloud photo is automatically deleted.
- Cloud expiration/deletion must work independently of whether the booth tablet is powered on.
- No customer account is required for initial download.
- No public gallery.

## 3. Users and roles

### Customer
Uses the booth, selects a template, captures photos, chooses delivery, prints, and scans the QR code.

### Owner / operator
Prepares and publishes templates, configures booth settings, monitors sessions and handles operational issues.

### System
Processes sessions, queues uploads, manages secure download links, tracks print jobs, and enforces retention.

## 4. Customer workflow

1. Welcome / start session.
2. Select an available template.
3. Position for camera preview.
4. Countdown and capture the required photos.
5. Retake individual photos where permitted.
6. Make basic crop, reposition, and zoom adjustments.
7. Preview the final composition.
8. Choose physical print and digital delivery (both may be selected).
9. Render and preserve the final high-resolution composition.
10. Submit a print job when printing is selected.
11. Upload the digital copy when internet is available.
12. Show the QR code only after the backend confirms the file is available.
13. Customer scans the QR code on their own phone and downloads the photo.
14. Complete the session and reset the booth without exposing the previous customer's content.

## 5. Template management workflow

1. Owner creates artwork externally.
2. Owner uploads the artwork into the management dashboard.
3. Owner defines canvas dimensions and photo slots.
4. Owner configures slot position, dimensions, rotation, and image-fitting/crop rules.
5. Owner previews the template using sample photos.
6. System validates required assets and slot configuration.
7. Owner saves and publishes the template.
8. Booth receives the published template through the selected synchronization/import method.

The template editor is a **lightweight slot configurator**, not a full graphic-design application.

## 6. MVP scope

### Booth application
- Welcome and session start.
- Template selection.
- Camera preview and countdown.
- Multi-photo capture and individual retakes.
- Basic crop/reposition/zoom.
- Final composition preview.
- High-resolution composition rendering.
- Print and digital delivery selection.
- Local print-job handling.
- Digital upload queue and retry.
- QR display only after successful upload/readiness confirmation.
- Session completion and safe reset.

### Owner dashboard
- Protected owner access.
- Artwork upload.
- Photo-slot configuration.
- Template preview and validation.
- Template organization and publish/unpublish.
- Basic booth/template configuration.

### Digital delivery
- Secure upload.
- Unique, unguessable download link.
- QR code generation.
- Mobile-friendly download page.
- Download from any internet connection.
- Seven-day link expiration.
- Seven-day cloud-photo retention and automatic deletion.
- Upload retry and delivery status.

### Reliability and privacy
- Offline capture and composition.
- Local template availability after synchronization.
- Print locally when supported by the chosen printer.
- Preserve finished output when printing/uploading fails.
- Prevent one session's content from appearing in the next session.
- Server-enforced authorization and retention.

## 7. Explicitly out of MVP

- Customer accounts.
- Public photo galleries.
- Social-media posting.
- Payments and booking.
- Advanced filters or AI photo enhancement.
- AI-generated templates.
- Full graphic editor with typography/vector/layer tools.
- Remote fleet management.
- Analytics beyond operational status.
- DSLR support.
- Multi-printer support before hardware validation.
- Multi-booth synchronization.

## 8. Acceptance criteria

- The same core customer workflow is available on supported iPadOS and Android devices.
- A booth session can capture and compose photos without internet.
- Previously synchronized templates remain usable offline.
- The final composition matches the configured template slots and preserves the required output resolution.
- A print failure does not delete or corrupt the finished composition.
- An upload failure is queued and retried without requiring the customer to repeat the session.
- No QR code is shown until the server confirms the digital file is downloadable.
- A customer can open the QR link using mobile data or another internet connection, without joining booth Wi-Fi.
- The download link becomes unusable after seven days.
- The associated cloud photo is automatically deleted after seven days, subject to documented operational cleanup behavior.
- A completed session is isolated from the next customer session.

## 9. Open decisions — do not assume

- Exact supported iPad and Android models / minimum OS versions.
- Printer make/model, SDK, connection method, supported OS versions.
- Print size, paper type, orientation, border/margin requirements, copies and reprints.
- Whether individual original captures are also delivered, or only the final composition.
- Whether repeated downloads are allowed during the seven-day window.
- Whether an owner can resend a delivery link.
- Whether pending uploads may remain on the tablet after the event and for how long.
- Template transfer method: cloud sync, local network, or manual import/export.
- Whether one booth or multiple booths will be operated.
- Venue connectivity expectations.
- Local tablet temporary-file cleanup policy.
- Business/payment/booking requirements.

## 10. Scope authority

Confirmed requirements in this document must not be silently changed. Proposed technical choices in `ARCHITECTURE.md` remain subject to hardware proof-of-concept and owner approval.
