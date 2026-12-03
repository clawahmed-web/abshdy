# Owner instructions — inserted patches

2026-12-03

Keep original V120 patch numbering, scope and order unchanged. New owner requests are separate inserted patches, identified by a suffix on the most recent original patch (for example 013-A, 013-B). Implement and verify these additions before resuming the next original patch (014 in this example). Do not renumber or replace the original 120, and track inserted patches separately from original progress.

Immediate priority: a usable Android APK or a working website URL the owner can open now, not merely code archives or percentage reports. Debug APK is acceptable for testing; it must be labeled and its server requirements made clear. Keep the current Android build running; avoid cancelling it with unrelated commits. No public exposure of a private server or repository; no paid infrastructure without approval. Verify actual APK artifact or actual hosted site before advertising it as available. Android must not be described as standalone AI while it depends on a server.

Inserted scope: 013-A Android testable preview (build, install, connection validation); 013-B handwritten OCR data acquisition/training and held-out 5,000-image test, as specified in HANDWRITING_OCR_PLAN.md (split into further suffixes if needed). The original Patch 014 remains unchanged and follows the inserted work. Neither inserted scope is complete until its corresponding real checks pass.
