"""Content QA: validates scenes schema & weighted storytelling/pacing score."""
import json
from pathlib import Path
from typing import Any
from engine.common.migrations import migrate_scenes
from engine.common.validator import ValidationError, validate_data
from engine.content.evaluator import evaluate_story


def run_content_qa(project_dir: Path) -> dict[str, Any]:
    scenes_path = project_dir / "scenes.json"
    if not scenes_path.exists():
        return {"status": "SKIPPED", "checks": [], "warnings": ["scenes.json not present"]}

    raw_scenes = json.loads(scenes_path.read_text(encoding="utf-8"))
    scenes_data = migrate_scenes(raw_scenes, title=project_dir.name)
    schema_ok = True
    schema_err = ""
    try:
        validate_data(scenes_data, "scenes")
    except ValidationError as exc:
        schema_ok = False
        schema_err = str(exc)

    research_path = project_dir / "research.json"
    research = json.loads(research_path.read_text(encoding="utf-8")) if research_path.exists() else None
    score_res = evaluate_story(scenes_data, research)

    checks = [
        {"name": "scenes_schema", "ok": schema_ok, "detail": schema_err or "v2.0.0 valid"},
        {"name": "content_score", "ok": bool(score_res["passed"]), "detail": f"{score_res['total_score']}/100 (min {score_res['min_threshold']})"},
    ]
    status = "PASS" if all(c["ok"] for c in checks) else "FAIL"
    return {"status": status, "checks": checks, "warnings": score_res.get("warnings", []), "score": score_res}
