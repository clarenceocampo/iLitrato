# Active Handoff — Couple Photo Booth

**Recipient:** Planning / architecture validation  
**Current phase:** Pre-implementation proof-of-concept planning

## Current approved direction

Build one shared customer booth application with React Native + TypeScript for both iPadOS and Android. Use Swift/Kotlin only for platform-specific native integrations where required. Keep the owner template dashboard as a separate React + Vite web application. Supabase/PostgreSQL remains a candidate cloud backend, not a locked provider decision.

## Task

Prepare a hardware proof-of-concept plan before substantial application implementation.

1. Identify candidate tablet models for both platforms.
2. Identify candidate photo printers and official SDKs for iPadOS and Android.
3. Verify SDK support, OS versions, connection types, commercial licensing, and React Native integration options.
4. Define a minimal camera -> capture -> template composition -> print prototype.
5. Define offline test cases.
6. Identify any finding that would require changing the selected React Native architecture.

## Constraints

- Do not change the confirmed product scope.
- Preserve both-platform launch intent.
- Preserve physical printing and QR delivery as MVP requirements.
- Preserve template Option A.
- Preserve seven-day link and cloud-photo retention.
- Do not assume AirPrint, Android system printing, or a vendor SDK will work until tested on the exact printer.
- Do not build two separate full native applications without presenting evidence and obtaining approval.
- Do not request or expose real secrets or production customer data.
- Do not claim hardware compatibility or tests passed without actual evidence.

## Deliverable

A concise proof-of-concept decision report containing:
- Candidate devices and printer model(s).
- Official SDK/documentation links.
- Confirmed compatibility facts vs unknowns.
- Required native modules.
- React Native integration risks.
- Test plan and acceptance criteria.
- Recommendation: proceed with shared React Native architecture, adjust native boundaries, or reconsider only if evidence requires it.

## Stop condition

Do not begin full product implementation until the actual printer integration path and a minimum cross-platform camera/composition/printing test plan are understood and approved.
