# Owner priority — handwriting and prescription OCR

Requested 2026-12-03: Arabic handwriting (connected letters), English cursive, and difficult handwritten medical prescriptions. Target: a held-out evaluation of 5,000 distinct labeled images, separate from training data. Do not claim trained or evaluated until actual runs are recorded.

## Manifest split-integrity rule

Every manifest row must include a stable `documentId` for its parent source document or page, even when the evaluated image is a line or word crop. All rows sharing a `documentId` must stay in the same train, validation, or test split. The benchmark harness rejects missing document IDs and cross-split document reuse, in addition to writer overlap and duplicate source images. For datasets without trustworthy parent-document identifiers, do not count derived crops toward the held-out target until provenance is resolved.

## Proposed held-out corpus
- 1,750 modern Arabic handwritten images.
- 1,750 English cursive handwritten images.
- 1,500 de-identified prescription images, including Arabic, English and mixed-language clinical handwriting.
- Include multiple writers, mobile photos, blur, skew, low resolution, varied ink and layout. Count source images, not duplicate augmentations or repeated line crops of the same source image. Record unit (page/line) and report results separately.
- Use writer/document-disjoint train/validation/test splits; hash and deduplicate across splits. Training requires a separate licensed labeled corpus.

## Candidate sources (license and access checks required)
- KHATT modern Arabic handwriting: https://catalog.ldc.upenn.edu/LDC2015T23
- IAM English handwriting: https://fki.tic.heia-fr.ch/databases/iam-handwriting-database
- Muharaf historical Arabic lines: https://huggingface.co/datasets/aamijar/muharaf-public (research/limited license; check before use).
- BHCP-DOC clinical English/Urdu prescriptions: https://l3i-share.univ-lr.fr/2025BHCP-DOC/ (research-only; Urdu is not Arabic; supplementary only).
- Arabic/English prescription data must be obtained with clear consent, de-identification, suitable permissions and human-verified transcription. Do not scrape private patient records, commit them to GitHub, or pay for datasets without owner approval.

## Pipeline and acceptance
1. Keep current local Tesseract as printed baseline; compare handwriting-capable open models with compatible licenses, then fine-tune a suitable model only if resources and permissions permit.
2. Evaluate CER, WER, exact match, abstention/coverage per language and image quality; for prescriptions independently score literal medicine-name, strength, unit, and instruction transcription. Include genuinely difficult samples.
3. Preserve original text and uncertain spans; never invent a drug name, dose, or instruction. Output is a draft transcription requiring pharmacist/doctor verification, never a prescription or dispensing recommendation. No automatic medication decisions.
4. Store data/models/reports containing sensitive records locally outside git; commit only code, aggregate metrics, and reproducible non-sensitive manifests. CPU baseline and optional GPU training; no paid infrastructure without owner approval.
5. Keep APK preview an independent priority. The 4 synthetic printed fixtures in Patch 013 are not handwritten tests and do not count toward 5,000.

## Data-source review — 2026-12-04

- **KHATT:** the official LDC catalog describes Arabic handwriting from 1,000 writers with separate train/validation/test data. Access uses the LDC non-member agreement; its applicable fee is shown only after login. It is not acquired, and it is excluded from the no-cost plan unless the owner approves a free license or a price.
- **IAM Handwriting Database:** the official page lists 13,353 labeled English line images from 657 writers and a writer-independent task with 1,861 test lines from 128 writers. Download requires registration and the terms limit use to non-commercial research. This may cover part of the English evaluation only after the account holder obtains access and confirms that project use fits the terms; it does not cover clinical prescriptions.
- **Muharaf:** the dataset page lists 24,495 Arabic manuscript line images and CC BY-NC-SA 4.0. It is historical manuscript material, not modern handwriting or prescription data, so it can only be supplementary and must retain its license/citation conditions.
- **BHCP-DOC:** the official page lists 893 prescription documents and 11,008 lines, primarily English and Urdu; access is by contacting the authors, use is limited to academic/non-commercial research, and redistribution is prohibited without permission. It does not satisfy the 1,500-prescription-image target or the Arabic prescription requirement. No contact was made and no files were acquired.
- **SAQR:** the existing CC-BY test split has supported the documented small Arabic pilot only; it does not satisfy the required language balance or 5,000-image total.

The first source review found no corpus matching all requirements. Follow-up results below identify supplementary sources, but none closes the full target. Do not start training or count a source toward the 5,000 target until access, exact license, unit of evaluation, split provenance, and writer/document separation are verified. No dataset files have been added to the repository.

## Follow-up data-source review — 2026-12-04

- **AHAWP Arabic handwriting:** the Mendeley record lists 53,199 alphabet crops, 8,144 word crops, and 241 paragraph images from 82 writers; the paragraph images use only three fixed prompts. The dataset record lists CC BY-NC 3.0. It may support controlled letter/word checks, but it is too narrow for the 1,750-image free-form Arabic cohort.
- **Arabic Documents OCR:** the publisher describes 10,000 CC0 document images and requires a request form. It provides line boxes but only titles have full Arabic transcriptions, so it is not a fully labeled line-recognition test set.
- **RxHandBD:** Zenodo v1 lists 5,578 English handwritten prescription word crops, with 1,115 in its test split and an MIT license. It is a possible supplementary word-level OCR check; the record does not document writer/document-disjoint splits, and crops are not complete prescription pages or full medication-instruction transcriptions.
- **Image-to-Text Bilingual Prescriptions:** Mendeley v2 lists 1,000 handwritten prescription pages with Bangla and English annotations, patient identifiers blacked out, under CC BY 4.0. It is a potentially useful supplementary cohort, but Bangla is not Arabic.
- **Curated Bangladesh Prescriptions:** Mendeley v2 lists 200 de-identified printed/handwritten Bangla, English, and mixed Bangla-English pages under CC BY 4.0. Its annotations locate medicine-name regions but do not provide full transcription text; it is not sufficient for line-level CER/WER.
- None of these additional candidates closes the required Arabic, English, and prescription composition with verified writer/document separation. No dataset was downloaded. Keep each as supplementary only unless its source units, labels, split provenance, and exact license are verified against the acceptance plan.

Status: scope documented; dataset acquisition, 5,000-image benchmark and model training are not yet performed.

## Harness verification — 2026-12-04

The manifest's writer/document split guards passed GitHub Actions [GitHub Actions run 47348837557](https://github.com/clawahmed-web/abshdy/actions/runs/47348837557); the workflow passed Node 28/28, backup restore verification, Android debug APK build, and the APK no-Internet-permission check. This validates the tooling only. Dataset acquisition, training, and the 5,000-image held-out evaluation remain open.
