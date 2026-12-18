"""Technical QA: container, codec, sample rate, resolution, FPS, duration, silent gaps."""
import json
import re
import subprocess as sp
from pathlib import Path
from typing import Any


def _run(*args: str) -> str:
    return sp.run(args, capture_output=True, text=True, encoding="utf-8", errors="replace", check=True).stdout


def _ff_stderr(path: Path, *args: str) -> str:
    return sp.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), *args, "-f", "null", "-"],
        capture_output=True, text=True, encoding="utf-8", errors="replace", check=True,
    ).stderr


def run_technical_qa(video_path: Path, platform_cfg: dict[str, Any], gcfg: dict[str, Any]) -> dict[str, Any]:
    info = json.loads(_run("ffprobe", "-v", "error", "-print_format", "json", "-show_streams", "-show_format", str(video_path)))
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = next(s for s in info["streams"] if s["codec_type"] == "audio")
    num, den = map(int, v["r_frame_rate"].split("/"))
    fps = num / den
    dur = float(info["format"]["duration"])
    res = [int(v["width"]), int(v["height"])]
    sr = int(a["sample_rate"])

    sil_log = _ff_stderr(video_path, "-vn", "-af", "silencedetect=n=-40dB:d=0.5")
    gaps = [float(x) for x in re.findall(r"silence_duration: ([\d.]+)", sil_log)]

    dmin = float(platform_cfg["duration_sec"]["min"])
    dmax = float(platform_cfg["duration_sec"]["max"])
    rec_lo, rec_hi = platform_cfg["duration_sec"]["recommended"]
    exp_res = list(platform_cfg["resolution"])

    checks = [
        {"name": "resolution", "ok": res == exp_res, "detail": f"{res[0]}x{res[1]}"},
        {"name": "fps", "ok": fps >= float(platform_cfg["fps"]), "detail": f"{fps:.0f}"},
        {"name": "video_codec", "ok": v.get("codec_name") == "h264", "detail": str(v.get("codec_name"))},
        {"name": "audio_codec_and_sr", "ok": a.get("codec_name") == "aac" and sr == int(platform_cfg["sample_rate"]), "detail": f"{a.get('codec_name')} @ {sr} Hz"},
        {"name": "duration_bounds", "ok": dmin <= dur <= dmax, "detail": f"{dur:.1f}s (bounds {dmin}-{dmax}s)"},
        {"name": "silent_gaps_over_0.5s", "ok": not gaps, "detail": f"{gaps}"},
    ]
    warnings = []
    if not (rec_lo <= dur <= rec_hi) and dmin <= dur <= dmax:
        warnings.append(f"Duration {dur:.1f}s outside recommended {rec_lo}-{rec_hi}s sweet spot")

    status = "PASS" if all(c["ok"] for c in checks) else "FAIL"
    return {"status": status, "checks": checks, "warnings": warnings, "duration": dur}
