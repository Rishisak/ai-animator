"""Audio QA: integrated LUFS, true peak, voice-above-music gap, TTS consistency."""
import math
import re
import subprocess as sp
from pathlib import Path
from typing import Any


def _windows_db(path: Path, step: float = 0.5) -> list[float]:
    out = sp.run([
        "ffmpeg", "-v", "error", "-i", str(path), "-af",
        f"aresample=16000,asetnsamples={int(16000 * step)},astats=metadata=1:reset=1,"
        "ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-",
        "-f", "null", "-",
    ], capture_output=True, text=True, encoding="utf-8", errors="replace", check=True).stdout
    return [float(x) for x in re.findall(r"RMS_level=(\S+)", out)]


def run_audio_qa(
    video_path: Path,
    voice_path: Path | None,
    music_path: Path | None,
    voice_meta: dict[str, Any] | None,
    gcfg: dict[str, Any],
) -> dict[str, Any]:
    thresh = gcfg["quality_thresholds"]
    ebur = sp.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(video_path), "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True, encoding="utf-8", errors="replace", check=True,
    ).stderr.split("Summary:")[1]
    lufs = float(re.search(r"I:\s+(-?[\d.]+) LUFS", ebur)[1])
    peak = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", ebur)[1])
    lo, hi = thresh["lufs_range"]

    checks = [
        {"name": "loudness_lufs", "ok": lo <= lufs <= hi, "detail": f"{lufs} LUFS"},
        {"name": "true_peak_dbfs", "ok": peak <= float(thresh["max_true_peak_dbtp"]), "detail": f"{peak} dBFS"},
    ]

    if voice_meta is not None:
        consistent = bool(voice_meta.get("engine_consistency_verified", False))
        checks.append({"name": "non_mixed_tts", "ok": consistent, "detail": f"engine={voice_meta.get('tts_engine')}"})

    if voice_path and voice_path.exists() and music_path and music_path.exists():
        pairs = [(a, b) for a, b in zip(_windows_db(voice_path), _windows_db(music_path)) if a > -30 and math.isfinite(b)]
        if pairs:
            gap = sorted(a - b for a, b in pairs)[len(pairs) // 2]
            checks.append({
                "name": "voice_above_music_db",
                "ok": gap >= float(thresh["min_voice_above_music_db"]),
                "detail": f"{gap:.1f} dB (median)",
            })

    status = "PASS" if all(c["ok"] for c in checks) else "FAIL"
    return {"status": status, "checks": checks, "warnings": []}
