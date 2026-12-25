# Inserted patch 013-B — Handwriting benchmark split integrity

## Scope

Harden the handwriting benchmark manifest before acquiring or evaluating the requested held-out corpus. This is an inserted suffix; it does not change the original 120-patch numbering.

## Implemented

- Each manifest row now requires a stable `documentId` identifying the parent page or source document, including when the evaluated image is a line or word crop.
- The validator rejects a parent document appearing in more than one train, validation, or test split. Existing writer-disjoint, duplicate-source, and duplicate-image checks remain.
- Added regression assertions for missing document IDs and for different writer/source-image crops from the same document crossing train/test.

## Evidence

The [GitHub Actions run 47348837557](https://github.com/clawahmed-web/abshdy/actions/runs/47348837557) passed: Node suite 28/28, JavaScript syntax checks, backup restore verification (6 files / 11,774 bytes), Android debug APK build, and the APK no-Internet-permission check.

## Still open

- No dataset was acquired or added to the repository.
- The 5,000-image held-out evaluation, training, English cursive cohort, modern Arabic cohort, and consented/de-identified prescription cohort have not been completed.
- Existing SAQR and Nuqta/TrOCR pilots remain small exploratory checks, not a substitute for the requested benchmark.
- Stable parent-document provenance must be verified for any external crop dataset before counting it toward the target.

## Next

Run the GitHub Node and Android verification for this change, record the actual outcome, then continue licensed corpus acquisition and phone/model checks. Do not begin original Patch 015 until inserted 013-A/013-B acceptance work is complete.
