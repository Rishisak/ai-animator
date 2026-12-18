"""Stage 4b: Whisper word alignment and 30fps RMS lip-sync envelope with WAV hash caching."""
import json
import subprocess as sp
from pathlib import Path
from typing import Any
import numpy as np
from faster_whisper import WhisperModel
from engine.common.cache import load_manifest, save_manifest, sha256_file, sha256_json
from engine.common.config_loader import load_config
from engine.common.validator import validate_data
from engine.common.versioning import CURRENT_SCHEMA_VERSION

FPS = 30
WIDTH = 1080
HEIGHT = 1920


def ff_decode(wav_path: Path, sr: int) -> np.ndarray:
    p = sp.run(
        ["ffmpeg", "-v", "error", "-i", str(wav_path), "-ar", str(sr), "-ac", "1", "-f", "f32le", "-"],
        capture_output=True,
        check=True,
    )
    return np.frombuffer(p.stdout, dtype=np.float32).copy()


def _align_tokens(tokens: list[str], raw_words: list[dict[str, Any]], vdur: float) -> list[dict[str, Any]]:
    words: list[dict[str, Any]] = []
    if len(raw_words) == len(tokens):
        for st, rw in zip(tokens, raw_words):
            t0 = round(rw["t0"], 3)
            t1 = round(max(t0 + 0.08, rw["t1"]), 3)
            words.append({"w": st, "t0": t0, "t1": t1})
    elif raw_words:
        t0_span, t1_span = raw_words[0]["t0"], raw_words[-1]["t1"]
        n = len(tokens)
        for i, st in enumerate(tokens):
            ia = min(int(round(i * len(raw_words) / n)), len(raw_words) - 1)
            ib = min(max(ia, int(round((i + 1) * len(raw_words) / n)) - 1), len(raw_words) - 1)
            t0 = raw_words[ia]["t0"] if n <= len(raw_words) else t0_span + (t1_span - t0_span) * (i / n)
            t1 = raw_words[ib]["t1"] if n <= len(raw_words) else t0_span + (t1_span - t0_span) * ((i + 1) / n)
            words.append({"w": st, "t0": round(t0, 3), "t1": round(max(t0 + 0.08, t1), 3)})
    else:
        n = max(1, len(tokens))
        for i, st in enumerate(tokens):
            words.append({"w": st, "t0": round(vdur * i / n, 3), "t1": round(vdur * (i + 1) / n, 3)})
    return words


def align_and_build_voice_meta(
    project_dir: Path,
    scenes_data: dict[str, Any],
    tts_info: dict[str, Any],
) -> dict[str, Any]:
    """Extract word timestamps + 30fps RMS lip-sync amp and write validated voice_meta.json."""
    acfg = load_config("audio_profiles")["whisper"]
    gcfg = load_config("global")["project_defaults"]
    end_pad = float(gcfg["end_padding_sec"])
    voice_dir = project_dir / "audio" / "voice"
    wcache_path = project_dir / "audio" / ".whisper_cache.json"
    wcache = load_manifest(wcache_path)

    whisper: WhisperModel | None = None
    timeline: list[dict[str, Any]] = []
    cur_t = 0.0
    hashes: dict[str, str] = {}

    for sc in scenes_data["scenes"]:
        sid = sc["id"]
        wpath = voice_dir / f"{sid}.wav"
        whash = sha256_file(wpath)
        hashes[sid] = whash
        timing = sc.get("timing", {})
        pb = float(timing.get("pause_before", sc.get("pause_before", 0.0)))
        pa = float(timing.get("pause_after", sc.get("pause_after", 0.0)))
        sig = sha256_json({"wav": whash, "line": sc["line"], "pb": pb, "pa": pa, "model": acfg["model"]})

        cached = wcache.get(sid)
        if cached and cached.get("sig") == sig:
            vdur = float(cached["voice_dur"])
            base_words = cached["words"]
            amp = cached["amp"]
            nframes = int(cached["nframes"])
        else:
            audio16 = ff_decode(wpath, 16000)
            vdur = len(audio16) / 16000.0
            if whisper is None:
                whisper = WhisperModel(acfg["model"], device="cpu", compute_type=acfg["compute_type"])
            segs, _ = whisper.transcribe(audio16, language="en", word_timestamps=True, beam_size=5)
            raw_words = [
                {"w": w.word.strip(), "t0": float(w.start), "t1": float(w.end)}
                for seg in segs
                for w in (seg.words or [])
                if w.word.strip()
            ]
            base_words = _align_tokens(sc["line"].split(), raw_words, vdur)
            nframes = max(1, int(round((pb + vdur + end_pad + pa) * FPS)))
            win = int(16000 / FPS)
            amp = []
            # Normalize scene speech peak gently so quiet/loud speakers trigger mouth openness accurately
            peak_rms = max(0.05, float(np.percentile(np.abs(audio16), 95))) if len(audio16) else 0.1
            for fi in range(nframes):
                lt = fi / FPS - pb
                if lt < 0 or lt >= vdur:
                    amp.append(0.0)
                else:
                    s0 = int(lt * 16000)
                    chunk = audio16[s0:min(len(audio16), s0 + win)]
                    rms = float(np.sqrt(np.mean(chunk * chunk))) if len(chunk) else 0.0
                    amp.append(round(min(1.0, (rms / peak_rms) * 0.42), 4))
            wcache[sid] = {"sig": sig, "voice_dur": round(vdur, 4), "words": base_words, "amp": amp, "nframes": nframes}

        sc_dur = nframes / FPS
        local_words = [
            {
                "w": w["w"],
                "t0": round(w["t0"] + pb, 3),
                "t1": round(w["t1"] + pb, 3),
                "gt0": round(cur_t + w["t0"] + pb, 3),
                "gt1": round(cur_t + w["t1"] + pb, 3),
            }
            for w in base_words
        ]
        timeline.append({
            "id": sid,
            "speaker": sc["speaker"],
            "line": sc["line"],
            "t0": round(cur_t, 4),
            "t1": round(cur_t + sc_dur, 4),
            "dur": round(sc_dur, 4),
            "pause_before": pb,
            "voice_dur": round(vdur, 4),
            "pause_after": pa,
            "f0": int(round(cur_t * FPS)),
            "f1": int(round((cur_t + sc_dur) * FPS)),
            "nframes": nframes,
            "words": local_words,
            "amp": amp,
            "sfx": sc.get("sfx", ""),
        })
        cur_t += sc_dur

    save_manifest(wcache_path, wcache)
    total_frames = sum(s["nframes"] for s in timeline)
    total_dur = total_frames / FPS
    meta = {
        "schema_version": CURRENT_SCHEMA_VERSION,
        "fps": FPS,
        "width": WIDTH,
        "height": HEIGHT,
        "duration": round(total_dur, 4),
        "total_frames": total_frames,
        "tts_engine": tts_info["tts_engine"],
        "engine_consistency_verified": bool(tts_info["engine_consistency_verified"]),
        "audio_hashes": hashes,
        "scenes": timeline,
    }
    validate_data(meta, "voice_meta")
    (project_dir / "voice_meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    return meta
