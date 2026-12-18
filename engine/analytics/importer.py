"""Stage 9a: Import real exported CSV/JSON metrics into analytics/performance.json."""
import csv
import json
from pathlib import Path
from typing import Any
from engine.common.validator import validate_data
from engine.common.versioning import CURRENT_SCHEMA_VERSION
from .analyzer import analyze_performance


def _parse_csv(path: Path) -> dict[str, Any]:
    """Parse a generic retention CSV (columns: t_sec, retention_pct, plus optional summary header/fields)."""
    timeline: list[dict[str, float]] = []
    with path.open(encoding="utf-8", newline="") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            t_key = next((k for k in row if "time" in k.lower() or "t_sec" in k.lower() or "sec" in k.lower()), None)
            r_key = next((k for k in row if "ret" in k.lower() or "pct" in k.lower()), None)
            if t_key and r_key and row[t_key] and row[r_key]:
                timeline.append({"t_sec": float(row[t_key]), "retention_pct": float(row[r_key])})
    return {"retention_timeline": timeline}


def import_metrics_file(
    project_dir: Path,
    source_path: Path,
    *,
    platform: str,
    video_id: str,
    published_at: str,
    views: int = 0,
    avg_view_duration_sec: float = 0.0,
    avg_percentage_viewed: float = 0.0,
    likes: int = 0,
    comments: int = 0,
    shares: int = 0,
    follows_or_subscribers: int | None = None,
    reach_or_impressions: int | None = None,
    viewed_pct: float | None = None,
) -> Path:
    """Import CSV/JSON analytics export into project's performance.json and run retention analysis."""
    if source_path.suffix.lower() == ".csv":
        raw = _parse_csv(source_path)
    else:
        raw = json.loads(source_path.read_text(encoding="utf-8"))

    timeline = raw.get("retention_timeline", [])
    vvs = raw.get("viewed_vs_swiped_pct")
    if vvs is None and viewed_pct is not None:
        vvs = {"viewed": round(viewed_pct, 2), "swiped_away": round(max(0.0, 100.0 - viewed_pct), 2)}

    entry: dict[str, Any] = {
        "platform": raw.get("platform", platform),
        "video_id": str(raw.get("video_id", video_id)),
        "published_at": str(raw.get("published_at", published_at)),
        "views": int(raw.get("views", views)),
        "reach_or_impressions": raw.get("reach_or_impressions", reach_or_impressions),
        "viewed_vs_swiped_pct": vvs,
        "avg_view_duration_sec": float(raw.get("avg_view_duration_sec", avg_view_duration_sec)),
        "avg_percentage_viewed": float(raw.get("avg_percentage_viewed", avg_percentage_viewed)),
        "engagement": raw.get("engagement", {
            "likes": likes,
            "comments": comments,
            "shares": shares,
            "follows_or_subscribers": follows_or_subscribers,
        }),
        "retention_timeline": timeline,
    }

    perf_dir = project_dir / "analytics"
    perf_dir.mkdir(parents=True, exist_ok=True)
    perf_path = perf_dir / "performance.json"
    if perf_path.exists():
        perf = json.loads(perf_path.read_text(encoding="utf-8"))
        entries = [e for e in perf.get("entries", []) if not (e["platform"] == entry["platform"] and e["video_id"] == entry["video_id"])]
        entries.append(entry)
    else:
        perf = {"schema_version": CURRENT_SCHEMA_VERSION, "video_title": project_dir.name, "entries": [entry]}
        entries = perf["entries"]

    perf["entries"] = entries
    analyze_performance(project_dir, perf)
    validate_data(perf, "performance")
    perf_path.write_text(json.dumps(perf, indent=2), encoding="utf-8")
    return perf_path
