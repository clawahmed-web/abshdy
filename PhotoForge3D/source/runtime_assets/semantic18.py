"""Optional local SegFormer human parsing. No automatic download or image upload."""
import argparse
from pathlib import Path

GROUPS = {'background': 0, 'hair': 1, 'face': 2, 'left-leg': 2, 'right-leg': 2, 'left-arm': 2, 'right-arm': 2, 'upper-clothes': 3, 'skirt': 3, 'pants': 3, 'dress': 3, 'left-shoe': 4, 'right-shoe': 4, 'hat': 5, 'sunglasses': 5, 'belt': 5, 'bag': 5, 'scarf': 5}

def groups_for(labels):
    out = [GROUPS.get(str(labels[i]).strip().lower(), 0) for i in range(len(labels))]
    if set(out) != set(range(6)):
        raise ValueError('Choose a compatible human/clothes parsing model with all required label groups')
    return out

def segment(model_dir, folder):
    import torch
    import numpy as np
    from PIL import Image
    from transformers import AutoImageProcessor, AutoModelForSemanticSegmentation
    model_dir, folder = Path(model_dir).resolve(), Path(folder).resolve()
    if not (model_dir / 'config.json').is_file():
        raise ValueError('Local model config.json missing')
    processor = AutoImageProcessor.from_pretrained(str(model_dir), local_files_only=True, trust_remote_code=False)
    model = AutoModelForSemanticSegmentation.from_pretrained(str(model_dir), local_files_only=True, trust_remote_code=False, use_safetensors=True).eval().to('cpu')
    mapping = groups_for(model.config.id2label)
    lut = np.asarray(mapping, dtype=np.uint8)
    for i in range(4):
        with Image.open(folder / f'view{i}.png') as src:
            im = src.convert('RGB')
        if im.size != (384, 384):
            raise ValueError('Unexpected input image dimensions')
        with torch.inference_mode():
            inputs = processor(images=im, return_tensors='pt')
            logits = model(**inputs).logits
            scores = torch.nn.functional.interpolate(logits, size=(384,384), mode='bilinear', align_corners=False).softmax(dim=1)
            confidence, labels = scores.max(dim=1)
        out = lut[labels[0].cpu().numpy()]
        out[confidence[0].cpu().numpy() < .60] = 0
        Image.fromarray(out).save(folder / f'mask{i}.png')

if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--model', required=True)
    p.add_argument('--folder', required=True)
    a = p.parse_args()
    segment(a.model, a.folder)
