# Inserted patch 013-A — HONOR 400 Pro local model guide

Date: 2026-12-04  
State: Partially implemented; CI and physical-phone verification pending.

## Delivered in this checkpoint

- Added an in-app, optional source link for a small LiteRT-LM text-model candidate so the owner can import a model without a server or a bundled model download.
- Identified the candidate by its exact filename, kept model files out of the repository, and explained that an initial download is optional and subsequent local chat needs no internet or always-on PC.
- The recommended Qwen3 0.6B INT4 file is explicitly marked text-only. The app disables its image/OCR button when that exact file is imported, while leaving unknown compatible model files available for later vision testing.
- Added Android unit coverage for candidate recognition and catalog bounds. No Android Internet permission was added.

## Device fit and limits

The owner identified the phone as HONOR 400 Pro and reports it is updated. HONOR's regional specification page lists Snapdragon 8 Gen 3, Android 15 at launch, and 12 GB RAM / 512 GB storage for that regional configuration: https://www.honor.com/sd/phones/honor-400-pro/spec/. The Android app pins LiteRT-LM 0.16.1.

The LiteRT Community model card lists the Qwen3 0.6B INT4 file at about 347 MB, Apache 2.0, and an Android/Kotlin CPU example: https://huggingface.co/litert-community/Qwen3-0.6B-int4. Published device measurements used a Samsung Galaxy S26 and LiteRT-LM 0.16.0, not the owner's HONOR phone. These are reasons to try the small CPU model first, not proof of HONOR compatibility, Arabic quality, latency, or memory use. The model is text-only and does not provide OCR or vision.

## Verification

- Android unit tests, debug APK build, and no-Internet-permission check: pending this commit's GitHub Actions run.
- Real installation, first model load, Arabic/English prompts, memory/temperature behavior, image-button state, and offline operation on the HONOR 400 Pro: not yet verified.
- No model weights or user data were added to Git.

## Next

Record CI evidence after the run completes, then resume the remaining inserted OCR evaluation work and original Patch 015 in order. Keep 013-A partial until phone-side inference is exercised.
