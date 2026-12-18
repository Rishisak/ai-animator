#!/usr/bin/env python3
"""End-to-end AI Animator 2.0 pipeline CLI for a project folder."""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from engine.animation import scaffold_video_build
from engine.audio import align_and_build_voice_meta, build_audio_mix, generate_voice_lines
from engine.common.migrations import migrate_scenes
from engine.common.validator import validate_data
from engine.content import compile_script_to_scenes, evaluate_story
from engine.publishing import package_publishing_bundles
from engine.rendering import render_platforms
from engine.storyboard import build_storyboard
from qa.qa_check import run_all_qa


def main() -> None:
    ap = argparse.ArgumentParser(description="Run AI Animator 2.0 pipeline stages 2-8.")
    ap.add_argument("--project", required=True, help="created videos/<Title>")
    ap.add_argument("--engine", default="auto", choices=["auto", "gemini", "kokoro"])
    ap.add_argument("--platforms", default="instagram,youtube")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--force-render", action="store_true")
    args = ap.parse_args()

    proj = Path(args.project)
    if not proj.is_absolute():
        proj = ROOT / proj
    platforms = tuple(p.strip() for p in args.platforms.split(",") if p.strip())

    # Stage 2: script.md -> scenes.json (or validate/migrate existing scenes.json)
    script_md = proj / "script.md"
    scenes_path = proj / "scenes.json"
    if script_md.exists():
        scenes_data = compile_script_to_scenes(script_md)
        scenes_path.write_text(json.dumps(scenes_data, indent=2), encoding="utf-8")
    elif scenes_path.exists():
        raw = json.loads(scenes_path.read_text(encoding="utf-8"))
        scenes_data = migrate_scenes(raw, title=proj.name)
        validate_data(scenes_data, "scenes")
        scenes_path.write_text(json.dumps(scenes_data, indent=2), encoding="utf-8")
    else:
        raise FileNotFoundError(f"Missing script.md or scenes.json in {proj}")

    eval_res = evaluate_story(scenes_data)
    print(f"Content score: {eval_res['total_score']}/100 (passed={eval_res['passed']})")

    # Stage 3: storyboard.json
    sb = build_storyboard(scenes_data)
    (proj / "storyboard.json").write_text(json.dumps(sb, indent=2), encoding="utf-8")

    # Stage 4: voice + alignment + mood mix
    tts_info = generate_voice_lines(proj, scenes_data, engine=args.engine)
    vm = align_and_build_voice_meta(proj, scenes_data, tts_info)
    build_audio_mix(proj, vm, mood=scenes_data.get("mood", "upbeat_warm"))

    # Stage 5: shared rig scaffold
    scaffold_video_build(proj)
    if not (proj / "video_build" / "scenes.js").exists():
        raise FileNotFoundError(f"Author custom scenes.js in {proj / 'video_build' / 'scenes.js'} before rendering.")

    # Stage 6: render IG/YT exports + covers
    render_platforms(proj, platforms=platforms, workers=args.workers, force=args.force_render)

    # Stage 7: modular QA (primary check on first platform; verifies all exported covers/videos)
    report = run_all_qa(proj, platform=platforms[0])
    if report["overall_status"] != "PASS":
        raise SystemExit(1)

    # Stage 8: publishing packs (human approval required)
    package_publishing_bundles(proj, platforms=platforms, require_qa_pass=True)
    print("Pipeline complete. Publishing awaits human review/approval.")


if __name__ == "__main__":
    main()
