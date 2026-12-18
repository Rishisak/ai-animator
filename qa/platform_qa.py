"""Platform QA: verifies IG/YT exports, covers, and storyboard safe zones."""
import json
import subprocess as sp
from pathlib import Path
from typing import Any


def _probe_image_dims(img_path: Path) -> list[int] | None:
    if not img_path.exists():
        return None
    out = sp.run(
        ["ffprobe", "-v", "error", "-print_format", "json", "-show_streams", str(img_path)],
        capture_output=True, text=True, check=True,
    ).stdout
    s = json.loads(out)["streams"][0]
    return [int(s["width"]), int(s["height"])]


def run_platform_qa(project_dir: Path, platform: str, pcfg: dict[str, Any]) -> dict[str, Any]:
    exp_dir = project_dir / pcfg["export"]["subdir"]
    mp4 = exp_dir / pcfg["export"]["filename"]
    cover = exp_dir / pcfg["export"].get("cover_filename", "cover.png")
    checks = [
        {"name": f"{platform}_video_exists", "ok": mp4.exists() and mp4.stat().st_size > 10_000, "detail": str(mp4.name)},
    ]
    dims = _probe_image_dims(cover)
    exp_dims = [int(pcfg["cover"]["width"]), int(pcfg["cover"]["height"])]
    checks.append({
        "name": f"{platform}_cover_dims",
        "ok": dims == exp_dims,
        "detail": f"{dims} (expected {exp_dims})",
    })

    sb_path = project_dir / "storyboard.json"
    if sb_path.exists():
        sb = json.loads(sb_path.read_text(encoding="utf-8"))
        sz = pcfg["safe_zones"]
        bad = []
        for s in sb.get("scenes", []):
            for ch in s.get("layers", {}).get("characters", []):
                if not (sz["x_min"] <= ch["x"] <= sz["x_max"]) or ch["scale"] < 0.80:
                    bad.append(f"{s['scene_id']}:{ch['who']}")
        checks.append({"name": f"{platform}_safe_zones_and_rig_scale", "ok": not bad, "detail": f"violations={bad}"})

    status = "PASS" if all(c["ok"] for c in checks) else "FAIL"
    return {"status": status, "checks": checks, "warnings": []}
