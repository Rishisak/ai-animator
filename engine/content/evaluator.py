"""Stage 2: Weighted pre-render story quality evaluator (internal heuristic)."""
from typing import Any
from engine.common.config_loader import load_config


def evaluate_story(
    scenes_data: dict[str, Any],
    research_data: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Score a V2 scenes payload across 7 weighted quality dimensions (0..100)."""
    gcfg = load_config("global")
    weights = gcfg["content_scoring_weights"]
    thresh = gcfg["quality_thresholds"]["min_content_score"]
    scenes = scenes_data.get("scenes", [])
    n = len(scenes)
    warnings: list[str] = []

    if not scenes:
        return {"total_score": 0.0, "passed": False, "breakdown": {}, "warnings": ["No scenes present"]}

    # 1. Hook strength (20%): concise first line (<16 words), curiosity/number/question/contrast
    first_line = scenes[0].get("line", "")
    fw = len(first_line.split())
    hook_score = 72.0
    if 4 <= fw <= 15:
        hook_score += 14.0
    if any(c in first_line for c in ("?", "!", "...")) or any(ch.isdigit() for ch in first_line):
        hook_score += 10.0
    if scenes[0].get("purpose") == "hook":
        hook_score += 4.0
    hook_score = min(100.0, hook_score)
    if fw > 18:
        warnings.append(f"Hook line is long ({fw} words); keep <= 15 words for crisp opening.")

    # 2. Story structure (20%): checks arc progression across scenes
    purposes = [s.get("purpose", "") for s in scenes]
    distinct = len(set(purposes))
    struct_score = 60.0 + min(25.0, distinct * 5.0)
    if n >= 6:
        struct_score += 10.0
    if "twist" in purposes or "conflict" in purposes:
        struct_score += 5.0
    struct_score = min(100.0, struct_score)
    if n < 5:
        warnings.append(f"Only {n} scenes; rich escalation usually needs >= 5 scenes.")

    # 3. Pacing (20%): word count within natural 25-55s duration bounds & reasonable line lengths
    total_words = sum(len(s.get("line", "").split()) for s in scenes)
    est_sec = total_words / 2.65 + n * 0.15 + sum(
        float(s.get("timing", {}).get("pause_after", 0.0)) for s in scenes
    )
    lo, hi = gcfg["project_defaults"]["duration_sec"]["recommended"]
    if lo <= est_sec <= hi:
        pacing_score = 94.0
    elif gcfg["project_defaults"]["duration_sec"]["min"] <= est_sec <= gcfg["project_defaults"]["duration_sec"]["max"]:
        pacing_score = 80.0
    else:
        pacing_score = 55.0
        warnings.append(f"Estimated duration {est_sec:.1f}s is outside recommended {lo}-{hi}s range.")

    # 4. Visual storytelling (15%): concrete actions & non-empty props/characters
    action_rich = sum(
        1 for s in scenes if len(s.get("action", "").split()) >= 4 and s.get("animation", {}).get("characters")
    )
    visual_score = 55.0 + 45.0 * (action_rich / n)

    # 5. Audio / SFX fit (10%): varied speakers/mood & non-empty SFX cues
    sfx_hits = sum(1 for s in scenes if str(s.get("sfx", "")).strip())
    speakers = len({s.get("speaker", "Narrator") for s in scenes})
    audio_score = 65.0 + 25.0 * (sfx_hits / n) + (10.0 if speakers >= 2 else 4.0)
    audio_score = min(100.0, audio_score)

    # 6. Ending satisfaction (10%): clear resolution / CTA beat
    last_purpose = purposes[-1]
    ending_score = 92.0 if last_purpose in ("cta", "resolution", "twist") else 74.0

    # 7. Originality (5%): reads research overlap risk when supplied
    risk = (research_data or {}).get("originality", {}).get("overlap_risk", "low")
    orig_score = {"low": 96.0, "medium": 75.0, "high": 45.0}.get(risk, 85.0)
    if risk == "high":
        warnings.append("High topic/title overlap with prior created videos.")

    breakdown = {
        "hook": round(hook_score, 1),
        "story_structure": round(struct_score, 1),
        "pacing": round(pacing_score, 1),
        "visual_storytelling": round(visual_score, 1),
        "audio": round(audio_score, 1),
        "ending": round(ending_score, 1),
        "originality": round(orig_score, 1),
    }
    total = round(sum(breakdown[k] * weights[k] for k in weights), 2)
    return {
        "total_score": total,
        "min_threshold": thresh,
        "passed": total >= thresh,
        "estimated_duration_sec": round(est_sec, 2),
        "total_words": total_words,
        "breakdown": breakdown,
        "warnings": warnings,
    }
