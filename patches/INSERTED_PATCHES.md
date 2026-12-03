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

## Final add-on — PATCH-120-A (after original 120)

Owner instruction: leave all 120 original patches in their existing order. Put the expanded language and speech scope at the very end, as a separate PATCH-120-A; do not count it as one of the original 120. Keep the earlier 013-B handwriting/prescription baseline and 5,000-image requirement, but reserve expanded dialect-aware OCR and speech work for 120-A.

- OCR: recognize printed and handwritten Arabic (including Egyptian colloquial Arabic and connected/cursive handwriting), English cursive, Arabic diacritics including shadda, and difficult legible handwriting. Retain literal transcription alongside optional interpreted/normalized text; flag uncertainty rather than guessing. Preserve Arabic/English mixed text and numbers. Prescription transcription must require human verification.
- Speech-to-text: Egyptian Arabic, Modern Standard Arabic, English and representative regional Arabic dialects (Levantine, Gulf, Iraqi, Maghrebi, Sudanese); evaluate separately including code-switching, noisy recordings and different speakers. Distinguish recognition from understanding/translation. No claimed coverage before testing.
- Add accessible Android/web recording and file upload, permissions, review/edit before sending, explicit retention/delete controls; prefer local free models. Use consented/licensed audio, speaker-disjoint test sets, and report WER/CER per dialect. No paid services without approval.
- This final add-on is not implemented or verified yet.

## Owner decision — local-only architecture (supersedes cloud proposal)

- 013-C: verified Nuqta 0.8B via actual local Ollama and authenticated OCR API. Five identical SAQR Arabic handwriting lines: Tesseract CER 69.46%, Nuqta CER 6.38%, Nuqta WER 29.63%, exact match 1/5. Node 28/28 and APK build passed. Evidence: runs 47146374874 and 47146374666. Limited sample; not the 5,000-image evaluation.
- 013-D cloud experiment is shelved and must not be merged from chatgpt/patch-013-d-cloud. Its Node checks failed; no live provider request was verified. No OpenRouter/Gemini, hosted AI, API keys, or hosted storage in the default local-only version. Preserve that branch for history, do not delete it.
- Replace proposed 013-D/013-E cloud work with a local device runtime and persistence workstream. Android must run its own model inference and local data storage without a PC or an always-on remote server. Website may continue as a localhost app on a device running the backend; do not promise a standalone browser engine unless implemented and tested. Initial optional model downloads do not constitute cloud inference. No auto-upload of images or private records.
- Preserve earlier original 120 patches and the final 120-A scope. Do not count this scope decision as a completed implementation. Standalone Android inference and offline device testing remain open; existing APK is a server-dependent WebView wrapper.
