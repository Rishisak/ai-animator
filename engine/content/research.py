"""Stage 1: Topic research, originality checks, and historical analytics lessons."""
import json
import re
from pathlib import Path
from typing import Any
from engine.common.config_loader import ROOT, load_config
from engine.common.validator import validate_data
from engine.common.versioning import CURRENT_SCHEMA_VERSION


def list_prior_titles(created_dir: Path | None = None) -> list[str]:
    base = created_dir or (ROOT / "created videos")
    if not base.exists():
        return []
    return sorted(p.name for p in base.iterdir() if p.is_dir())


def load_recent_lessons(created_dir: Path | None = None, limit: int = 5) -> list[str]:
    """Read compact learning hints from historical analytics/performance.json files."""
    base = created_dir or (ROOT / "created videos")
    if not base.exists():
        return []
    lessons: list[str] = []
    for p in sorted(base.glob("*/analytics/performance.json")):
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        for entry in data.get("entries", []):
            for item in entry.get("analysis", {}).get("lessons_for_next_script", []):
                if item not in lessons:
                    lessons.append(item)
    return lessons[:limit]


def _token_overlap(a: str, b: str) -> float:
    ta = set(re.findall(r"[a-z0-9]+", a.lower()))
    tb = set(re.findall(r"[a-z0-9]+", b.lower()))
    if not ta or not tb:
        return 0.0
    return len(ta & tb) / len(ta | tb)


def assess_originality(topic: str, angle: str, prior_titles: list[str]) -> dict[str, Any]:
    max_sim = max((_token_overlap(f"{topic} {angle}", t) for t in prior_titles), default=0.0)
    risk = "high" if max_sim >= 0.55 else ("medium" if max_sim >= 0.30 else "low")
    return {
        "angle": angle,
        "prior_titles_checked": prior_titles,
        "overlap_risk": risk,
    }


def build_research(
    *,
    topic: str,
    genre: str,
    angle: str,
    content_objective: str,
    emotional_journey: list[str] | None = None,
    key_facts: list[str] | None = None,
    audience: str | None = None,
    trend_dependency: str = "evergreen",
    platform_targets: list[str] | None = None,
    created_dir: Path | None = None,
) -> dict[str, Any]:
    cfg = load_config("global")["project_defaults"]
    prior = list_prior_titles(created_dir)
    lessons = load_recent_lessons(created_dir)
    payload: dict[str, Any] = {
        "schema_version": CURRENT_SCHEMA_VERSION,
        "topic": topic,
        "genre": genre,
        "audience": audience or cfg["audience"],
        "language": cfg["language"],
        "content_objective": content_objective,
        "emotional_journey": emotional_journey or ["curiosity", "tension", "twist", "clarity"],
        "originality": assess_originality(topic, angle, prior),
        "trend_dependency": trend_dependency,
        "platform_targets": platform_targets or cfg["platforms"],
        "key_facts": key_facts or [],
        "historical_lessons_applied": lessons,
    }
    validate_data(payload, "research")
    return payload
