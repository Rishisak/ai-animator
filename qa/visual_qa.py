"""Visual QA: frame-to-frame motion continuity, blank-frame detection, 1-fps contact sheet."""
import math
import subprocess as sp
from pathlib import Path
from typing import Any


def run_visual_qa(
    video_path: Path,
    dur: float,
    sheet_path: Path,
    gcfg: dict[str, Any],
) -> dict[str, Any]:
    out = sp.run([
        "ffmpeg", "-v", "error", "-i", str(video_path), "-an", "-vf",
        "fps=12,scale=270:480,tblend=all_mode=difference,signalstats,"
        "metadata=print:key=lavfi.signalstats.YAVG:file=-",
        "-f", "null", "-",
    ], capture_output=True, text=True, encoding="utf-8", errors="replace", check=True).stdout

    per: dict[int, list[float]] = {}
    t = 0.0
    for line in out.splitlines():
        if "pts_time" in line:
            t = float(line.split("pts_time:")[1])
        elif "YAVG=" in line:
            per.setdefault(int(t), []).append(float(line.split("=")[1]))
    still = [s for s, vals in sorted(per.items()) if sum(vals) / len(vals) < 1.5]
    max_still = float(gcfg["quality_thresholds"]["max_low_motion_ratio"]) * dur

    # Verify non-blank frames sampled at 2fps
    y_out = sp.run([
        "ffmpeg", "-v", "error", "-i", str(video_path), "-an", "-vf",
        "fps=2,scale=135:240,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-",
        "-f", "null", "-",
    ], capture_output=True, text=True, encoding="utf-8", errors="replace", check=True).stdout
    lumas = [float(line.split("=")[1]) for line in y_out.splitlines() if "YAVG=" in line]
    blank_frames = [i for i, y in enumerate(lumas) if y < 6.0]

    cols = 5
    rows = max(1, math.ceil(dur / cols))
    sheet_path.parent.mkdir(parents=True, exist_ok=True)
    sp.run([
        "ffmpeg", "-v", "error", "-y", "-i", str(video_path), "-vf",
        f"fps=1,scale=216:-1,tile={cols}x{rows}", "-frames:v", "1", str(sheet_path),
    ], check=True)

    checks = [
        {"name": "low_motion_seconds", "ok": len(still) <= max_still, "detail": f"{len(still)} -> {still}"},
        {"name": "no_blank_frames", "ok": not blank_frames, "detail": f"blank_samples={blank_frames}"},
        {"name": "contact_sheet_written", "ok": sheet_path.exists() and sheet_path.stat().st_size > 1000, "detail": sheet_path.name},
    ]
    status = "PASS" if all(c["ok"] for c in checks) else "FAIL"
    return {"status": status, "checks": checks, "warnings": []}
