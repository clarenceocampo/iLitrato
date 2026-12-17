# Couple Photo Booth — Template Schema (Draft)

**Status:** Proposed format; validate with design and renderer prototypes  
**Last updated:** 2026-12-15

## 1. Template approach

Use **Option A: Background Artwork + Configurable Photo Slots**.

The owner designs the visual artwork externally and uploads it. The management dashboard only configures photo-slot geometry and fitting behavior. The booth composes captured photos into the defined slots.

A full graphic editor is explicitly excluded from the MVP.

## 2. Supported assets

Initial proposal:
- Background artwork: PNG or JPEG.
- Transparency: PNG where needed.
- Asset dimensions and file size must be validated.
- SVG and other formats remain unsupported until rendering/security requirements are assessed.

## 3. Coordinate system

- Define a fixed logical canvas width and height per template.
- Store slot positions in canvas-relative units or normalized coordinates, not device screen pixels.
- Rendering must preserve aspect ratio and produce a deterministic output size.
- Rotation, clipping, and crop behavior must be consistent across iPadOS and Android.
- The dashboard preview and booth renderer must use the same schema semantics.

## 4. Proposed JSON shape

Illustrative only; not yet a frozen contract:

```json
{
  "schemaVersion": 1,
  "templateId": "uuid",
  "templateVersion": 1,
  "name": "Example template",
  "canvas": {
    "width": 1200,
    "height": 1800,
    "backgroundAsset": "artwork/background.png"
  },
  "slots": [
    {
      "id": "slot-1",
      "x": 80,
      "y": 120,
      "width": 500,
      "height": 650,
      "rotationDegrees": 0,
      "fit": "cover",
      "crop": {
        "horizontalAlignment": 0.5,
        "verticalAlignment": 0.5
      },
      "captureOrder": 1
    }
  ],
  "output": {
    "format": "jpeg",
    "quality": 0.95
  }
}
```

The exact crop model, coordinate units, and output settings require a renderer proof-of-concept.

## 5. Slot configuration

Each slot should define:
- Stable slot ID.
- Position and dimensions.
- Optional rotation.
- Fit behavior (`cover` or `contain`, subject to final UX decision).
- Crop alignment / user adjustment rules.
- Capture order or mapping to a captured photo.

Slot validation must reject:
- Missing or duplicate IDs.
- Non-positive dimensions.
- Invalid or non-finite coordinates.
- Unsupported rotation or fit values.
- Slots outside the allowed canvas bounds unless intentional overflow is explicitly supported.
- Missing or invalid background assets.

## 6. Dashboard capabilities

MVP:
- Upload artwork.
- Set canvas dimensions.
- Add, move, resize, and rotate photo slots.
- Configure fit/crop behavior.
- Preview with sample photos.
- Validate and save draft.
- Publish a versioned template.
- Organize templates and mark them unavailable.

Not MVP:
- Freeform drawing.
- Text/typography editor.
- Vector tools.
- Layer management for arbitrary graphics.
- Stickers or filters.
- AI artwork generation.

## 7. Versioning and synchronization

- Published templates are immutable versions.
- Editing a published template creates a new draft/version.
- Each session records the exact template ID and version used.
- Booth downloads and caches published template assets.
- Do not silently replace a template currently used by an active session.
- Transfer method (cloud sync, local network, or manual import/export) remains undecided.

## 8. Cross-platform renderer requirements

The same template must render consistently on iPadOS and Android:
- Same canvas dimensions and slot geometry.
- Same rotation direction and anchor behavior.
- Same crop/fitting semantics.
- Same output orientation and file format.
- Stable high-resolution output suitable for the selected print size.

Build visual regression fixtures with known input photos and expected output compositions.
