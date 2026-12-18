"""Stage 4a: Non-mixed Gemini / Kokoro-ONNX TTS generator with content-hash caching."""
import base64
import os
import time
from pathlib import Path
from typing import Any
from engine.common.cache import load_manifest, save_manifest, sha256_file, sha256_json
from engine.common.config_loader import ROOT, load_config
from engine.common.validator import validate_data


def _load_env(env_path: Path) -> None:
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def _try_gemini(scenes: list[dict[str, Any]], voice_dir: Path, cache: dict[str, Any], model_name: str) -> tuple[bool, dict[str, str]]:
    if not os.environ.get("GEMINI_API_KEY"):
        return False, {}
    try:
        from google import genai
        from google.genai import types
    except ImportError:
        return False, {}

    client = genai.Client(
        http_options=types.HttpOptions(timeout=35000, retry_options=types.HttpRetryOptions(attempts=1))
    )
    hashes: dict[str, str] = {}
    for sc in scenes:
        sid = sc["id"]
        out = voice_dir / f"{sid}.wav"
        key = sha256_json({"engine": "gemini", "model": model_name, "voice": sc["voice"], "style": sc["style"], "line": sc["line"]})
        if out.exists() and cache.get(sid) == key and out.stat().st_size > 2000:
            hashes[sid] = sha256_file(out)
            continue
        for attempt in range(1, 3):
            try:
                resp = client.interactions.create(
                    model=model_name,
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
                out.write_bytes(base64.b64decode(resp.output_audio.data))
                cache[sid] = key
                hashes[sid] = sha256_file(out)
                time.sleep(6.2)
                break
            except Exception as exc:
                msg = str(exc)
                if "per day" in msg.lower() or "quota" in msg.lower():
                    return False, {}
                if "429" in msg and attempt == 1:
                    time.sleep(32)
                else:
                    return False, {}
    return True, hashes


def _run_kokoro(
    scenes: list[dict[str, Any]],
    voice_dir: Path,
    cache: dict[str, Any],
    kokoro_cfg: dict[str, Any],
    voice_overrides: dict[str, str] | None = None,
    narrator_speed: float | None = None,
) -> dict[str, str]:
    import numpy as np
    import soundfile as sf
    from kokoro_onnx import Kokoro

    mod_dir = ROOT / "kokoro_models"
    model_path = mod_dir / "kokoro-v1.0.onnx"
    voices_path = mod_dir / "voices-v1.0.bin"
    if not model_path.exists() or not voices_path.exists():
        raise FileNotFoundError(f"Missing Kokoro models in {mod_dir}. Run: python scripts/setup_models.py")

    kokoro = Kokoro(str(model_path), str(voices_path))
    hashes: dict[str, str] = {}

    for sc in scenes:
        sid = sc["id"]
        sp = sc.get("speaker", "Narrator")
        spec = dict(kokoro_cfg.get(sp, kokoro_cfg["Narrator"]))
        if voice_overrides and sp in voice_overrides:
            vname = voice_overrides[sp]
            spec["voice"] = vname
            spec["lang"] = "en-gb" if vname.startswith(("bf_", "bm_")) else "en-us"
        if sp == "Narrator" and narrator_speed is not None:
            spec["speed"] = narrator_speed

        out = voice_dir / f"{sid}.wav"
        key = sha256_json({"engine": "kokoro", "spec": spec, "line": sc["line"]})
        if out.exists() and cache.get(sid) == key and out.stat().st_size > 2000:
            hashes[sid] = sha256_file(out)
            continue

        text = sc["line"].replace("...", ", ")
        audio, sr = kokoro.create(
            text,
            voice=spec["voice"],
            speed=float(spec["speed"]),
            lang=spec["lang"],
            trim=True,
            sentence_pause=0.22,
            clause_pause=0.10,
        )
        idx = np.where(np.abs(audio) > 0.008)[0]
        if len(idx) > 0:
            audio = audio[max(0, int(idx[0]) - int(0.02 * sr)):min(len(audio), int(idx[-1]) + int(0.03 * sr))]
        sf.write(str(out), audio, sr, subtype="PCM_16")
        cache[sid] = key
        hashes[sid] = sha256_file(out)
    return hashes


def generate_voice_lines(
    project_dir: Path,
    scenes_data: dict[str, Any],
    *,
    engine: str = "auto",
    voice_overrides: dict[str, str] | None = None,
    narrator_speed: float | None = None,
) -> dict[str, Any]:
    """Generate non-mixed per-scene WAV files and return engine + hash metadata."""
    validate_data(scenes_data, "scenes")
    _load_env(ROOT / ".env")
    tcfg = load_config("global")["tts"]
    scenes = scenes_data["scenes"]
    voice_dir = project_dir / "audio" / "voice"
    voice_dir.mkdir(parents=True, exist_ok=True)
    cache_path = voice_dir / ".tts_cache.json"
    cache = load_manifest(cache_path)

    if engine in ("auto", "gemini"):
        if cache.get("_engine") == "gemini" or engine == "gemini":
            pass
        ok, hashes = _try_gemini(scenes, voice_dir, cache, tcfg["gemini_model"])
        if ok:
            cache["_engine"] = "gemini"
            save_manifest(cache_path, cache)
            return {"tts_engine": "gemini", "engine_consistency_verified": True, "audio_hashes": hashes}
        if engine == "gemini":
            raise RuntimeError("Gemini TTS requested but unavailable or quota exceeded.")
        # Never mix engines: invalidate non-kokoro cached WAVs when switching
        if cache.get("_engine") != "kokoro":
            for wav in voice_dir.glob("*.wav"):
                wav.unlink()
            cache = {}

    hashes = _run_kokoro(scenes, voice_dir, cache, tcfg["kokoro_voices"], voice_overrides, narrator_speed)
    cache["_engine"] = "kokoro"
    save_manifest(cache_path, cache)
    return {"tts_engine": "kokoro", "engine_consistency_verified": True, "audio_hashes": hashes}
