#!/usr/bin/env python3
"""Download local CPU Kokoro-ONNX models and verify Montserrat-ExtraBold font."""
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MOD = ROOT / "kokoro_models"
FONTS = ROOT / "fonts"
MOD.mkdir(parents=True, exist_ok=True)
FONTS.mkdir(parents=True, exist_ok=True)

ASSETS = [
    (
        "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx",
        MOD / "kokoro-v1.0.onnx",
        100_000_000,
    ),
    (
        "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin",
        MOD / "voices-v1.0.bin",
        10_000_000,
    ),
    (
        "https://github.com/google/fonts/raw/main/ofl/montserrat/static/Montserrat-ExtraBold.ttf",
        FONTS / "Montserrat-ExtraBold.ttf",
        100_000,
    ),
]

for url, dest, min_bytes in ASSETS:
    if dest.exists() and dest.stat().st_size >= min_bytes:
        print(f"OK (cached): {dest.relative_to(ROOT)} ({dest.stat().st_size:,} bytes)")
        continue
    print(f"Downloading {dest.name} from {url} ...")
    urllib.request.urlretrieve(url, dest)
    print(f"Saved: {dest.relative_to(ROOT)} ({dest.stat().st_size:,} bytes)")

print("Setup complete.")
