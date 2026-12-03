# Owner priority — handwriting and prescription OCR

Requested 2026-12-03: Arabic handwriting (connected letters), English cursive, and difficult handwritten medical prescriptions. Target: a held-out evaluation of 5,000 distinct labeled images, separate from training data. Do not claim trained or evaluated until actual runs are recorded.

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

Status: scope documented; dataset acquisition, 5,000-image benchmark and model training are not yet performed.
