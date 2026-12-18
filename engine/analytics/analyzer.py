"""Stage 9b: Retention drop-off analysis and historical comparison."""
import json
from pathlib import Path
from typing import Any
from engine.common.config_loader import ROOT


def _historical_avg_pct(exclude_project: str) -> float | None:
    base = ROOT / "created videos"
    if not base.exists():
        return None
    vals: list[float] = []
    for p in base.glob("*/analytics/performance.json"):
        if p.parent.parent.name == exclude_project:
            continue
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        for e in data.get("entries", []):
            vals.append(float(e.get("avg_percentage_viewed", 0.0)))
    return round(sum(vals) / len(vals), 2) if vals else None


def analyze_performance(project_dir: Path, perf_data: dict[str, Any]) -> dict[str, Any]:
    """Identify retention drop-off scenes and generate lessons for Stage 1-2."""
    vm_path = project_dir / "voice_meta.json"
    vm_scenes = json.loads(vm_path.read_text(encoding="utf-8")).get("scenes", []) if vm_path.exists() else []
    hist_avg = _historical_avg_pct(project_dir.name)

    def scene_at(t_sec: float) -> str | None:
        for sc in vm_scenes:
            if float(sc["t0"]) <= t_sec <= float(sc["t1"]):
                return sc["id"]
        return None

    for entry in perf_data.get("entries", []):
        curve = sorted(entry.get("retention_timeline", []), key=lambda x: float(x["t_sec"]))
        drops: list[dict[str, Any]] = []
        for i in range(1, len(curve)):
            delta = float(curve[i]["retention_pct"]) - float(curve[i - 1]["retention_pct"])
            if delta <= -8.0:
                t_sec = float(curve[i]["t_sec"])
                drops.append({
                    "t_sec": t_sec,
                    "delta_pct": round(delta, 2),
                    "scene_id": scene_at(t_sec),
                })

        avg_pct = float(entry.get("avg_percentage_viewed", 0.0))
        lessons: list[str] = []
        if curve and curve[min(2, len(curve) - 1)]["retention_pct"] < 70.0:
            lessons.append("Tighten opening 3 seconds hook visual contrast.")
        for d in drops[:2]:
            if d["scene_id"]:
                lessons.append(f"Review pacing/clarity in scene {d['scene_id']} around {d['t_sec']:.1f}s ({d['delta_pct']}%)")
        if not lessons and avg_pct >= 75.0:
            lessons.append("Strong pacing held >75% retention; preserve hook-to-twist cadence.")

        comp = f"vs historical avg {hist_avg}%" if hist_avg is not None else "baseline (no prior analytics)"
        entry["analysis"] = {
            "drop_off_points": drops,
            "summary": f"{entry['platform']} avg_pct={avg_pct:.1f}% ({comp}), {len(drops)} sharp drop(s).",
            "lessons_for_next_script": lessons,
        }
    return perf_data
