# Owner instructions — inserted patches

2026-12-03

Keep original V120 patch numbering, scope and order unchanged. New owner requests are separate inserted patches, identified by a suffix on the most recent original patch (for example 013-A, 013-B). Implement and verify these additions before resuming the next original patch (014 in this example). Do not renumber or replace the original 120, and track inserted patches separately from original progress.

Immediate priority: a usable Android APK or a working website URL the owner can open now, not merely code archives or percentage reports. Debug APK is acceptable for testing; it must be labeled and its server requirements made clear. Keep the current Android build running; avoid cancelling it with unrelated commits. No public exposure of a private server or repository; no paid infrastructure without approval. Verify actual APK artifact or actual hosted site before advertising it as available. Android must not be described as standalone AI while it depends on a server.

Inserted scope: 013-A Android testable preview (build, install, connection validation); 013-B handwritten OCR data acquisition/training and held-out 5,000-image test, as specified in HANDWRITING_OCR_PLAN.md (split into further suffixes if needed). The original Patch 014 remains unchanged and follows the inserted work. Neither inserted scope is complete until its corresponding real checks pass.

## 013-A — owner phone test follow-up

- Initial debug APK successfully built and installed/launched on the owner's physical Android device. Owner screenshot shows status-bar overlap (Connect inaccessible) and emulator-only 10.0.2.2 endpoint failure. Live AI use is not verified.
- Reworked Android connection layout with safe window insets, stacked full-width 52dp controls, keyboard Go handling, visible connection errors, and no emulator default on real phones. HTTPS is required on physical devices; no SSL bypass. Navigation restricted to selected scheme/host/port. Build and device retest pending.
- Bluetooth connection is not implemented in the present wrapper. Any future Bluetooth connection control must use the same safe layout; transport design and permission handling remain separate unverified work.
- Hosted HTTPS server and a real model are still prerequisites for usable AI. Do not mark 013-A complete until actual mobile connection and features are tested. Original Patch 014 remains next after inserted work.
