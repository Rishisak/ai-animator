#!/usr/bin/env python3
"""Consolidated AI Animator 2.0 QA orchestrator -> qa_report.json + qa_sheet.jpg."""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from engine.common.config_loader import load_config
from engine.common.validator import validate_data
from engine.common.versioning import CURRENT_SCHEMA_VERSION
from qa.technical_qa import run_technical_qa
from qa.audio_qa import run_audio_qa
from qa.visual_qa import run_visual_qa
from qa.content_qa import run_content_qa
from qa.platform_qa import run_platform_qa


def run_all_qa(project_dir: Path, *, platform: str = "instagram", platforms: tuple[str, ...] | None = None) -> dict:
    gcfg = load_config("global")
    pcfg = load_config(platform)
    plat_list = platforms or tuple(
        p for p in ("instagram", "youtube")
        if (project_dir / load_config(p)["export"]["subdir"]).exists()
    ) or (platform,)

    exp_video = project_dir / pcfg["export"]["subdir"] / pcfg["export"]["filename"]
    video_path = exp_video if exp_video.exists() else (project_dir / "final.mp4")
    if not video_path.exists():
        raise FileNotFoundError(f"Video not found for QA: {video_path}")

    voice_path = project_dir / "voice_full.wav"
    music_path = project_dir / "music_full.wav"
    vm_path = project_dir / "voice_meta.json"
    voice_meta = json.loads(vm_path.read_text(encoding="utf-8")) if vm_path.exists() else None

    tech = run_technical_qa(video_path, pcfg, gcfg)
    aud = run_audio_qa(video_path, voice_path, music_path, voice_meta, gcfg)
    vis = run_visual_qa(video_path, tech["duration"], project_dir / "qa_sheet.jpg", gcfg)
    cont = run_content_qa(project_dir)

    plat_checks: list[dict] = []
    plat_status = "PASS"
    for p in plat_list:
        pres = run_platform_qa(project_dir, p, load_config(p))
        plat_checks.extend(pres["checks"])
        if pres["status"] == "FAIL":
            plat_status = "FAIL"
    plat = {"status": plat_status, "checks": plat_checks, "warnings": []}

    modules = {
        "technical": tech,
        "audio": aud,
        "visual": vis,
        "content": cont,
        "platform": plat,
    }
    blocking: list[str] = []
    warnings: list[str] = []
    for mname, mres in modules.items():
        warnings.extend(mres.get("warnings", []))
        for chk in mres.get("checks", []):
            tag = "PASS" if chk["ok"] else "FAIL"
            print(f"[{mname}] {tag} {chk['name']}: {chk['detail']}")
            if not chk["ok"]:
                blocking.append(f"{mname}.{chk['name']}: {chk['detail']}")

    report = {
        "schema_version": CURRENT_SCHEMA_VERSION,
        "project": project_dir.name,
        "platform": platform,
        "overall_status": "PASS" if not blocking else "FAIL",
        "blocking_failures": blocking,
        "warnings": warnings,
        "qa_sheet_path": "qa_sheet.jpg",
        "modules": {k: {"status": v["status"], "checks": v["checks"]} for k, v in modules.items()},
    }
    validate_data(report, "qa_report")
    (project_dir / "qa_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"\nOverall QA: {report['overall_status']} ({len(blocking)} failure(s)). Sheet: {project_dir / 'qa_sheet.jpg'}")
    return report


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True, help="Project directory e.g. created videos/<Title>")
    ap.add_argument("--platform", default="instagram", choices=["instagram", "youtube"])
    args = ap.parse_args()

    proj = Path(args.project)
    if not proj.is_absolute():
        proj = ROOT / proj
    report = run_all_qa(proj, platform=args.platform)
    sys.exit(0 if report["overall_status"] == "PASS" else 1)


if __name__ == "__main__":
    main()
