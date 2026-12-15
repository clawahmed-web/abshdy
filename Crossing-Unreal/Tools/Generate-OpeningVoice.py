#!/usr/bin/env python3
"""Generate optional offline TTS placeholder speech; no network or voice cloning."""
import argparse
import re
import shutil
import subprocess
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATTERN = re.compile(r'\{"([A-Za-z]+)","[A-Za-z]+","([^"\n]+)","([^"\n]+)",\d+\.f\}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--language', choices=('EN', 'AR'), default='EN')
    parser.add_argument('--engine', default=shutil.which('espeak-ng') or shutil.which('espeak'))
    parser.add_argument('--output', type=Path, default=ROOT / 'Saved' / 'GeneratedOpeningVoice')
    args = parser.parse_args()
    if not args.engine:
        parser.error('Install eSpeak NG with the requested language voice.')
    voice = 'ar' if args.language == 'AR' else 'en'
    listing = subprocess.run([args.engine, '--voices'], check=True, capture_output=True, text=True).stdout
    if not any(len(row.split()) > 1 and row.split()[1] == voice for row in listing.splitlines()):
        parser.error('Requested voice is not installed: ' + voice)
    lines = PATTERN.findall((ROOT / 'Source/Crossing/Public/CrossingOpeningDialogue.h').read_text(encoding='utf-8'))
    if len(lines) != 16 or len({row[0] for row in lines}) != 16:
        raise RuntimeError('Unexpected dialogue catalog')
    args.output.mkdir(parents=True, exist_ok=True)
    for key, en, ar in lines:
        path = args.output / f'Voice_{args.language}_{key}.wav'
        if not path.exists():
            temp = path.with_suffix('.tmp.wav')
            try:
                subprocess.run([args.engine, '-v', voice, '-s', '155', '-w', str(temp), ar if voice == 'ar' else en], check=True)
                with wave.open(str(temp), 'rb') as audio:
                    if not audio.getnframes() or audio.getsampwidth() != 2:
                        raise RuntimeError('Invalid PCM16 audio: ' + key)
                temp.replace(path)
            finally:
                temp.unlink(missing_ok=True)
        print(path)


if __name__ == '__main__':
    main()
