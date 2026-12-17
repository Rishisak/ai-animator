#!/usr/bin/env python3
"""Generate all voice lines for a project using Gemini TTS or Kokoro-ONNX CPU fallback."""
import argparse
import base64
import json
import os
import time
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_env(env_path: Path) -> None:
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def wav_dur(path: Path) -> float:
    with wave.open(str(path), "rb") as wf:
        return wf.getnframes() / float(wf.getframerate())


def run_gemini(scenes: list, voice_dir: Path) -> bool:
    from google import genai
    from google.genai import types

    if not os.environ.get("GEMINI_API_KEY"):
        print("GEMINI_API_KEY missing; cannot use Gemini TTS.")
        return False

    client = genai.Client(
        http_options=types.HttpOptions(
            timeout=35000,
            retry_options=types.HttpRetryOptions(attempts=1),
        )
    )
    for sc in scenes:
        sid = sc["id"]
        out = voice_dir / f"{sid}.wav"
        if out.exists() and out.stat().st_size > 2000:
            print(f"Cached {sid}.wav ({wav_dur(out):.3f}s)")
            continue
        for attempt in range(1, 3):
            try:
                r = client.interactions.create(
                    model="gemini-3.8-flash-tts",
                    input=[{
                        "type": "user_input",
                        "content": [{
                            "type": "text",
                            "text": sc["line"],
                            "annotations": [{"type": "speech_metadata", "style": sc["style"]}],
                        }],
                    }],
                    response_format={"type": "audio"},
                    generation_config={"speech_config": [{"voice": sc["voice"]}]},
                )
                out.write_bytes(base64.b64decode(r.output_audio.data))
                print(f"Gemini {sid}.wav [{sc['speaker']}/{sc['voice']}] ({wav_dur(out):.3f}s)")
                time.sleep(6.2)
                break
            except Exception as exc:
                msg = str(exc)
                print(f"Gemini failed on {sid} (attempt {attempt}): {msg[:180]}")
                if "per day" in msg.lower() or "quota" in msg.lower():
                    return False
                if "429" in msg and attempt == 1:
                    time.sleep(32)
                else:
                    return False
    return True


def run_kokoro(scenes: list, voice_dir: Path, narrator_v: str, leo_v: str, toby_v: str, narrator_spd: float) -> None:
    import numpy as np
    import soundfile as sf
    from kokoro_onnx import Kokoro

    mod_dir = ROOT / "kokoro_models"
    model_path = mod_dir / "kokoro-v1.0.onnx"
    voices_path = mod_dir / "voices-v1.0.bin"
    if not model_path.exists() or not voices_path.exists():
        raise FileNotFoundError("Missing kokoro_models. Run: python scripts/setup_models.py")

    kokoro = Kokoro(str(model_path), str(voices_path))
    lang_for = lambda v: "en-gb" if v.startswith(("bf_", "bm_")) else "en-us"
    vmap = {
        "Narrator": (narrator_v, lang_for(narrator_v), narrator_spd),
        "Leo": (leo_v, lang_for(leo_v), 0.95),
        "Toby": (toby_v, lang_for(toby_v), 1.00),
    }

    total_dur = 0.0
    total_words = 0
    for sc in scenes:
        sid = sc["id"]
        sp = sc["speaker"]
        vname, lang, spd = vmap.get(sp, vmap["Narrator"])
        text = sc["line"].replace("...", ", ")
        audio, sr = kokoro.create(
            text, voice=vname, speed=spd, lang=lang, trim=True, sentence_pause=0.22, clause_pause=0.10
        )
        idx = np.where(np.abs(audio) > 0.008)[0]
        if len(idx) > 0:
            audio = audio[max(0, int(idx[0]) - int(0.02 * sr)):min(len(audio), int(idx[-1]) + int(0.03 * sr))]
        out = voice_dir / f"{sid}.wav"
        sf.write(str(out), audio, sr, subtype="PCM_16")
        dur = len(audio) / sr
        sc_dur = dur + 0.15 + float(sc.get("pause_before", 0.0)) + float(sc.get("pause_after", 0.0))
        total_dur += sc_dur
        total_words += len(sc["line"].split())
        print(f"Kokoro {sid}.wav [{sp}/{vname}] voice={dur:.3f}s scene={sc_dur:.3f}s")
    print(f"Total est={total_dur:.3f}s ({total_words / max(1e-6, total_dur):.2f} wps)")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True, help="Project dir e.g. created videos/<Title>")
    ap.add_argument("--engine", choices=["auto", "gemini", "kokoro"], default="auto")
    ap.add_argument("--narrator-voice", default="af_bella")
    ap.add_argument("--leo-voice", default="bm_daniel")
    ap.add_argument("--toby-voice", default="am_puck")
    ap.add_argument("--narrator-speed", type=float, default=0.90)
    args = ap.parse_args()

    load_env(ROOT / ".env")
    proj = Path(args.project)
    if not proj.is_absolute():
        proj = ROOT / proj
    scenes = json.loads((proj / "scenes.json").read_text(encoding="utf-8"))
    voice_dir = proj / "audio" / "voice"
    voice_dir.mkdir(parents=True, exist_ok=True)

    if args.engine == "gemini":
        if not run_gemini(scenes, voice_dir):
            raise SystemExit("Gemini TTS failed.")
        return

    if args.engine == "auto":
        if run_gemini(scenes, voice_dir):
            return
        print("Falling back to Kokoro-ONNX for ALL lines (never mixed)...")
        for f in voice_dir.glob("*.wav"):
            f.unlink()

    run_kokoro(scenes, voice_dir, args.narrator_voice, args.leo_voice, args.toby_voice, args.narrator_speed)


if __name__ == "__main__":
    main()
