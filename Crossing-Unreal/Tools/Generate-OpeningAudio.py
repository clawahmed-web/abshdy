#!/usr/bin/env python3
"""Generate original, synthetic placeholder loops. No third-party audio required."""
import argparse
import math
import random
import struct
import wave
from pathlib import Path

RATE = 22050
SECONDS = 8
BEDS = ("FarmDay", "FarmNight", "Canal", "DesertWind", "CityDay", "CityNight", "Interior", "Rain", "Wind")
SCORES = {"Exploration": (220, 277.18, 329.63), "Mystery": (164.81, 196, 246.94), "Tension": (110, 116.54, 155.56), "Trust": (196, 246.94, 293.66), "Royal": (130.81, 164.81, 196)}


def generate(key, index, destination):
    rng = random.Random(1907 + index)
    low = 0.0
    frames = bytearray()
    for i in range(RATE * SECONDS):
        t = i / RATE
        white = rng.uniform(-1, 1)
        low = 0.97 * low + 0.03 * white
        if key in SCORES:
            notes = SCORES[key]
            beat = int(t * 2) % 8
            env = math.sin(math.pi * ((t * 2) % 1)) ** 2
            signal = 0.12 * math.sin(math.tau * notes[beat % 3] * t) * env
            signal += sum(0.035 * math.sin(math.tau * n * t) for n in notes)
        elif key == "Rain":
            signal = 0.25 * white + 0.18 * low
        elif key in ("Wind", "DesertWind"):
            signal = low * (0.6 + 0.3 * math.sin(math.tau * t / 4))
        elif key == "Canal":
            signal = 0.22 * white * (0.6 + 0.35 * math.sin(math.tau * t * 1.5)) + 0.4 * low
        elif key in ("FarmDay", "FarmNight"):
            pulse = max(0.0, math.sin(math.tau * t * (0.75 if key == "FarmDay" else 2))) ** 12
            signal = 0.08 * low + 0.07 * pulse * math.sin(math.tau * (1900 if key == "FarmDay" else 3500) * t)
        else:
            signal = 0.15 * low + 0.025 * math.sin(math.tau * (65 if key == "Interior" else 110) * t)
        edge = min(1.0, i / (RATE * 0.025), (RATE * SECONDS - 1 - i) / (RATE * 0.025))
        frames.extend(struct.pack("<h", round(max(-0.95, min(0.95, signal * edge)) * 32767)))
    with wave.open(str(destination), "wb") as out:
        out.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        out.writeframes(frames)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "Saved" / "GeneratedOpeningAudio")
    parser.add_argument("--overwrite", action="store_true")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    for index, key in enumerate((*BEDS, *SCORES)):
        path = args.output / (key + ".wav")
        if not path.exists() or args.overwrite:
            generate(key, index, path)
        print(path)


if __name__ == "__main__":
    main()
