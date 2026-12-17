# Couple Photo Booth — Printing Specification

**Status:** Requirements confirmed; hardware and implementation unresolved  
**Last updated:** 2026-12-15

## 1. Product requirement

Physical printing is required for the initial release. Customers may receive a print and a digital copy from the same session.

The booth is portable. Printing should work without internet when the tablet and printer support a local connection.

## 2. Cross-platform architecture

Expose a shared TypeScript printing contract to the React Native application. Implement platform-specific adapters only as needed:

- iPadOS: Swift adapter calling the selected printer's supported iOS/iPadOS SDK or supported system interface.
- Android: Kotlin adapter calling the selected printer's Android SDK or supported system interface.

The adapter must report capabilities honestly. Do not assume all printers support connection discovery, detailed status, cancellation, or reliable job identifiers.

## 3. Required behavior

- Check printer availability before submitting a job where possible.
- Produce a print-ready composition at the required resolution.
- Submit the intended number of copies.
- Track job state where the SDK supports it.
- Preserve the finished image regardless of print success/failure.
- Provide a safe retry path.
- Avoid accidental duplicate prints after uncertain outcomes.
- Support local printing without cloud access if hardware permits.
- Provide operator-facing diagnostics for connection and printer errors.

## 4. Proposed shared interface

```ts
interface PrinterAdapter {
  getCapabilities(): Promise<PrinterCapabilities>;
  connect(): Promise<PrinterConnectionResult>;
  getStatus(): Promise<PrinterStatus>;
  print(
    imageUri: string,
    options: PrintOptions
  ): Promise<PrintResult>;
}
```

This is a conceptual boundary, not a promise that every vendor SDK provides these exact capabilities.

## 5. Hardware decisions required

Do not finalize printer implementation until these are known:
- Printer make and exact model.
- iPadOS and Android SDK availability and versions.
- Connection: USB, Wi-Fi, Bluetooth, or other.
- Supported tablet models and OS versions.
- Paper size and type.
- Output dimensions, orientation, margins/bleed.
- Required image resolution and color behavior.
- Number of copies and reprint policy.
- Whether printer status and job completion can be queried.
- SDK licensing, commercial-use terms, and distribution constraints.

## 6. Proof-of-concept acceptance

On one intended iPad and one intended Android tablet:
1. Connect to the actual candidate printer.
2. Print a known test composition.
3. Verify image scale, crop, color, orientation, and quality.
4. Test disconnect/reconnect.
5. Test printer unavailable, out-of-paper, and other available error states.
6. Disable internet and repeat a local print.
7. Verify a retry does not cause an unintended duplicate.
8. Confirm the native SDK can be integrated into the React Native development/build workflow.

No printer model or platform compatibility is assumed until these tests are completed.
