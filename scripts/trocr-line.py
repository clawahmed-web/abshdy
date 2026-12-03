"""Local-only line OCR candidate for an exploratory benchmark."""
import argparse
import json
from pathlib import Path

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("paths_json")
    parser.add_argument("model_dir")
    args = parser.parse_args()
    import torch
    from PIL import Image
    from transformers import TrOCRProcessor, VisionEncoderDecoderModel

    model_path = Path(args.model_dir).resolve(strict=True)
    paths = json.loads(Path(args.paths_json).read_text(encoding="utf-8"))
    if not isinstance(paths, list) or not 1 <= len(paths) <= 100:
        raise ValueError("Expected 1–100 local line images")
    torch.set_num_threads(min(4, torch.get_num_threads()))
    processor = TrOCRProcessor.from_pretrained(str(model_path), local_files_only=True, trust_remote_code=False)
    model = VisionEncoderDecoderModel.from_pretrained(str(model_path), local_files_only=True, trust_remote_code=False, use_safetensors=True)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model.to(device).eval()
    result = []
    with torch.inference_mode():
        for filename in paths:
            try:
                with Image.open(filename) as image:
                    if image.width * image.height > 20_000_000:
                        raise ValueError("Image pixel limit")
                    pixels = processor(images=image.convert("RGB"), return_tensors="pt").pixel_values.to(device)
                tokens = model.generate(pixels, max_new_tokens=160, num_beams=1, do_sample=False)
                result.append({"text": processor.batch_decode(tokens, skip_special_tokens=True)[0]})
            except Exception:
                result.append({"error": True})
    print(json.dumps(result, ensure_ascii=False))

if __name__ == "__main__":
    main()
