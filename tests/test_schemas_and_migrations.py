"""Unit tests for V2 JSON schemas, default configs, versioning, and V1->V2 migrations."""
import json
from pathlib import Path
import pytest
from jsonschema import Draft202012Validator

from engine.common import (
    CURRENT_SCHEMA_VERSION,
    ValidationError,
    detect_schema_version,
    is_compatible_major,
    migrate_scenes,
    migrate_voice_meta,
    validate_data,
    validate_file,
)

V2_ROOT = Path(__file__).resolve().parent.parent
V1_ROOT = V2_ROOT.parent / "AI animator"


def test_all_schemas_valid_draft_2020_12():
    schemas = list((V2_ROOT / "schemas").glob("*.schema.json"))
    assert len(schemas) == 7
    for sp in schemas:
        schema = json.loads(sp.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(schema)


def test_default_configs_and_platform_schemas():
    for cfg in ("global.json", "instagram.json", "youtube.json", "audio_profiles.json", "animation_profiles.json"):
        data = json.loads((V2_ROOT / "config" / cfg).read_text(encoding="utf-8"))
        assert detect_schema_version(data) == CURRENT_SCHEMA_VERSION
        assert is_compatible_major(data["schema_version"], 2)

    validate_file(V2_ROOT / "config" / "instagram.json", "platform_config")
    validate_file(V2_ROOT / "config" / "youtube.json", "platform_config")


def test_v2_sample_contracts_pass_and_bad_payload_fails():
    research = {
        "schema_version": "2.0.0",
        "topic": "Hidden cost of password reuse",
        "genre": "tech_safety",
        "audience": "Young-adult social media & banking users",
        "language": "en",
        "content_objective": "Teach unique passwords + 2FA in under 45 seconds",
        "emotional_journey": ["shock", "curiosity", "tension", "clarity"],
        "originality": {"angle": "Pizza app breach chain", "prior_titles_checked": [], "overlap_risk": "low"},
        "trend_dependency": "evergreen",
        "platform_targets": ["instagram", "youtube"],
    }
    validate_data(research, "research")

    storyboard = {
        "schema_version": "2.0.0",
        "seed": 42,
        "scenes": [
            {
                "scene_id": "01",
                "layers": {
                    "background": {"palette": "#171f3b", "parallax_speed": 95},
                    "characters": [{"who": "toby", "x": 350, "y": 1045, "scale": 0.88, "pose": "stand", "expr": "shocked", "age": 22}],
                    "foreground": {"particles": 20},
                },
                "camera": {"preset": "steady_push", "shake_amp": 0, "pan_px": [18, 12]},
                "visual_focus": "Shattering fictional app icons",
                "transition_in": {"type": "none", "frames": 0},
                "motion_events": [{"at_norm": 0.25, "kind": "shatter", "target": "mail_icon"}],
            }
        ],
    }
    validate_data(storyboard, "storyboard")

    qa_report = {
        "schema_version": "2.0.0",
        "project": "sample-project",
        "overall_status": "PASS",
        "blocking_failures": [],
        "warnings": [],
        "qa_sheet_path": "qa_sheet.jpg",
        "modules": {
            "technical": {"status": "PASS", "checks": []},
            "audio": {"status": "PASS", "checks": []},
            "visual": {"status": "PASS", "checks": []},
            "content": {"status": "PASS", "checks": []},
            "platform": {"status": "PASS", "checks": []},
        },
    }
    validate_data(qa_report, "qa_report")

    perf = {
        "schema_version": "2.0.0",
        "video_title": "Sample Video",
        "entries": [
            {
                "platform": "youtube",
                "video_id": "yt-001",
                "published_at": "2026-12-18T00:00:00Z",
                "views": 1200,
                "reach_or_impressions": 2400,
                "viewed_vs_swiped_pct": {"viewed": 68.5, "swiped_away": 31.5},
                "avg_view_duration_sec": 31.2,
                "avg_percentage_viewed": 88.4,
                "engagement": {"likes": 95, "comments": 12, "shares": 18, "follows_or_subscribers": 9},
                "retention_timeline": [{"t_sec": 0.0, "retention_pct": 100.0}, {"t_sec": 15.0, "retention_pct": 85.0}],
            }
        ],
    }
    validate_data(perf, "performance")

    bad_research = {"schema_version": "2.0.0", "topic": "x"}
    with pytest.raises(ValidationError):
        validate_data(bad_research, "research")


def test_v1_real_artifacts_migrate_cleanly():
    v1_projects = [
        ("Leo vs Toby - 10 years beats 20", "gemini", "upbeat_warm"),
        ("One password. Everything gone", "kokoro", "tense_minor"),
    ]
    for folder, engine_name, mood in v1_projects:
        proj = V1_ROOT / "created videos" / folder
        raw_scenes = json.loads((proj / "scenes.json").read_text(encoding="utf-8"))
        assert detect_schema_version(raw_scenes) == "1.0.0"

        v2_scenes = migrate_scenes(raw_scenes, title=folder, mood=mood)
        validate_data(v2_scenes, "scenes")
        assert migrate_scenes(v2_scenes, title=folder, mood=mood) == v2_scenes

        raw_vm = json.loads((proj / "voice_meta.json").read_text(encoding="utf-8"))
        assert detect_schema_version(raw_vm) == "1.0.0"

        v2_vm = migrate_voice_meta(raw_vm, tts_engine=engine_name)
        validate_data(v2_vm, "voice_meta")
        assert migrate_voice_meta(v2_vm, tts_engine=engine_name) == v2_vm
