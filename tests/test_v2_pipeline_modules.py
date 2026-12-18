"""Unit tests for V2 content, storyboard, publishing gate, and analytics learning."""
import json
from pathlib import Path
import pytest

from engine.analytics import import_metrics_file
from engine.common import validate_data
from engine.content import (
    build_research,
    compile_script_to_scenes,
    evaluate_story,
    generate_hook_alternatives,
    write_script_md,
)
from engine.publishing import package_publishing_bundles
from engine.storyboard import build_storyboard


def test_research_script_evaluator_and_storyboard(tmp_path: Path):
    hooks = generate_hook_alternatives("impulse buying", "waiting 24 hours")
    assert len(hooks) == 3 and all(h["brevity_ok"] for h in hooks)

    research = build_research(
        topic="The 24-hour impulse purchase rule",
        genre="personal_finance",
        angle="Toby buys flash-sale gadgets while Leo waits 24 hours",
        content_objective="Show how a 24-hour pause cuts impulse spending without feeling deprived",
        key_facts=["Most flash-sale urgency fades overnight", "Invested savings compound quietly"],
        created_dir=tmp_path,
    )
    validate_data(research, "research")

    proj = tmp_path / "Sample Story"
    rows = [
        {"id": "01", "speaker": "Narrator", "purpose": "hook", "emotion": "shocked", "line": "Why did waiting twenty four hours save Toby fifty thousand rupees?", "action": "Split flash-sale cart vs piggy bank; Leo and Toby pose", "sfx": "pop + chime", "pause_after": 0.0},
        {"id": "02", "speaker": "Toby", "purpose": "setup", "emotion": "smug", "line": "Look! Fifty percent off sneakers ending in ten minutes!", "action": "Toby holds phone showing countdown banner", "sfx": "tick", "pause_after": 0.0},
        {"id": "03", "speaker": "Leo", "purpose": "conflict", "emotion": "happy", "line": "Put it in your cart and sleep on it tonight.", "action": "Leo points calmly toward clock card", "sfx": "chime", "pause_after": 0.0},
        {"id": "04", "speaker": "Narrator", "purpose": "escalation", "emotion": "neutral", "line": "Seven days later, half those impulse carts never get opened again.", "action": "Phone cart notifications fade as calendar pages flip", "sfx": "whoosh", "pause_after": 0.3},
        {"id": "05", "speaker": "Narrator", "purpose": "twist", "emotion": "proud", "line": "Toby checks his account: three skipped buys stayed invested instead.", "action": "Coin stacks bounce cleanly beside green growth badge", "sfx": "coin", "pause_after": 0.0},
        {"id": "06", "speaker": "Leo", "purpose": "cta", "emotion": "proud", "line": "Wait twenty four hours before buying. Your future self wins.", "action": "Checklist badge ticks green while Leo points at camera", "sfx": "chord", "pause_after": 0.0},
    ]
    script_path = proj / "script.md"
    write_script_md(
        script_path,
        title="The 24-Hour Rule",
        mood="upbeat_warm",
        hook=rows[0]["line"],
        twist=rows[4]["line"],
        payoff="Saved rupees stay compounding",
        cta=rows[5]["line"],
        target_duration_sec=32.0,
        rows=rows,
    )
    scenes = compile_script_to_scenes(script_path)
    validate_data(scenes, "scenes")

    score = evaluate_story(scenes, research)
    assert score["passed"] is True
    assert score["total_score"] >= 70.0

    sb1 = build_storyboard(scenes, seed=7)
    sb2 = build_storyboard(scenes, seed=7)
    assert sb1 == sb2
    validate_data(sb1, "storyboard")


def test_publishing_blocks_without_pass_and_passes_with_approval_gate(tmp_path: Path):
    proj = tmp_path / "Publish Test"
    proj.mkdir()
    (proj / "scenes.json").write_text(json.dumps({
        "schema_version": "2.0.0",
        "title": "Publish Test",
        "mood": "upbeat_warm",
        "scenes": [{"id": "01", "speaker": "Leo", "line": "Save first, spend later."}],
    }), encoding="utf-8")

    with pytest.raises(RuntimeError, match="qa_report.json missing"):
        package_publishing_bundles(proj, require_qa_pass=True)

    (proj / "qa_report.json").write_text(json.dumps({
        "schema_version": "2.0.0",
        "project": "Publish Test",
        "overall_status": "FAIL",
        "blocking_failures": ["audio.loudness_lufs"],
        "warnings": [],
        "modules": {},
    }), encoding="utf-8")
    with pytest.raises(RuntimeError, match="Publishing blocked"):
        package_publishing_bundles(proj, require_qa_pass=True)

    (proj / "qa_report.json").write_text(json.dumps({
        "schema_version": "2.0.0",
        "project": "Publish Test",
        "overall_status": "PASS",
        "blocking_failures": [],
        "warnings": [],
        "modules": {},
    }), encoding="utf-8")
    outs = package_publishing_bundles(proj, platforms=("instagram", "youtube"), require_qa_pass=True)
    for plat, mpath in outs.items():
        meta = json.loads(mpath.read_text(encoding="utf-8"))
        assert meta["requires_human_approval"] is True
        assert meta["approved_for_publish"] is False
        assert (mpath.parent / "checklist.md").exists()


def test_analytics_importer_and_dropoff_mapping(tmp_path: Path):
    proj = tmp_path / "Analytics Test"
    proj.mkdir()
    (proj / "voice_meta.json").write_text(json.dumps({
        "fps": 30, "width": 1080, "height": 1920, "duration": 10.0, "total_frames": 300,
        "scenes": [
            {"id": "01", "t0": 0.0, "t1": 4.0},
            {"id": "02", "t0": 4.0, "t1": 10.0},
        ],
    }), encoding="utf-8")
    csv_src = tmp_path / "yt_retention.csv"
    csv_src.write_text("t_sec,retention_pct\n0,100\n3,95\n6,74\n9,69\n", encoding="utf-8")

    perf_path = import_metrics_file(
        proj,
        csv_src,
        platform="youtube",
        video_id="yt-xyz",
        published_at="2026-12-18T10:00:00Z",
        views=1500,
        avg_view_duration_sec=7.8,
        avg_percentage_viewed=78.0,
        likes=120,
        comments=14,
        shares=22,
    )
    perf = json.loads(perf_path.read_text(encoding="utf-8"))
    validate_data(perf, "performance")
    drops = perf["entries"][0]["analysis"]["drop_off_points"]
    assert len(drops) == 1
    assert drops[0]["scene_id"] == "02"
    assert drops[0]["delta_pct"] == -21.0
