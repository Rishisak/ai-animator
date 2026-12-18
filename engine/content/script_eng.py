"""Stage 2: Single-source script.md authoring, hook alternatives, and scenes.json compiler."""
import re
from pathlib import Path
from typing import Any
import yaml
from engine.common.config_loader import load_config
from engine.common.migrations import migrate_scenes
from engine.common.validator import validate_data
from engine.common.versioning import CURRENT_SCHEMA_VERSION


def generate_hook_alternatives(topic: str, core_contrast: str) -> list[dict[str, Any]]:
    """Generate ranked zero-LLM hook variations scored for curiosity and brevity."""
    candidates = [
        {"hook": f"Why {core_contrast} beats guessing every single time.", "pattern": "contrast"},
        {"hook": f"Most people miss this one rule about {topic.lower()}.", "pattern": "curiosity_gap"},
        {"hook": f"Wait before you decide: here is what {topic.lower()} actually costs.", "pattern": "pattern_interrupt"},
    ]
    for c in candidates:
        wc = len(c["hook"].split())
        c["word_count"] = wc
        c["brevity_ok"] = wc <= 15
    return candidates


def write_script_md(
    path: Path,
    *,
    title: str,
    mood: str,
    hook: str,
    twist: str,
    payoff: str,
    cta: str,
    target_duration_sec: float,
    rows: list[dict[str, Any]],
    quality_scores: dict[str, Any] | None = None,
    no_disclaimer: bool = True,
) -> None:
    """Write single-source-of-truth script.md with YAML frontmatter and scene table."""
    meta = {
        "schema_version": CURRENT_SCHEMA_VERSION,
        "title": title,
        "mood": mood,
        "no_disclaimer": no_disclaimer,
        "target_duration_sec": target_duration_sec,
        "hook": hook,
        "twist": twist,
        "payoff": payoff,
        "cta": cta,
        "quality_scores": quality_scores or {},
    }
    lines = ["---", yaml.safe_dump(meta, sort_keys=False).strip(), "---", "", f"# {title}", ""]
    lines.append("| # | Speaker | Purpose | Emotion | Line | Action | Background | SFX | PauseAfter | Retention |")
    lines.append("|---|---|---|---|---|---|---|---|---|---|")
    for idx, r in enumerate(rows, start=1):
        cells = [
            str(r.get("id", f"{idx:02d}")),
            str(r.get("speaker", "Narrator")),
            str(r.get("purpose", "setup")),
            str(r.get("emotion", "neutral")),
            str(r.get("line", "")).replace("|", "/"),
            str(r.get("action", "")).replace("|", "/"),
            str(r.get("background", "Warm studio paper backdrop")).replace("|", "/"),
            str(r.get("sfx", "pop")).replace("|", "/"),
            str(r.get("pause_after", 0.0)),
            str(r.get("retention_purpose", "Advance story")).replace("|", "/"),
        ]
        lines.append("| " + " | ".join(cells) + " |")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def parse_script_md(path: Path) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    """Parse YAML frontmatter + markdown scene table from script.md."""
    raw = path.read_text(encoding="utf-8")
    meta: dict[str, Any] = {}
    body = raw
    m = re.match(r"^---\s*\n(.*?)\n---\s*\n(.*)$", raw, flags=re.DOTALL)
    if m:
        meta = yaml.safe_load(m.group(1)) or {}
        body = m.group(2)

    rows: list[dict[str, Any]] = []
    headers: list[str] = []
    for line in body.splitlines():
        s = line.strip()
        if not s.startswith("|"):
            continue
        parts = [p.strip() for p in s.strip("|").split("|")]
        if not headers:
            headers = [p.lower() for p in parts]
            continue
        if all(set(p) <= {"-", ":"} for p in parts):
            continue
        row = {headers[i]: parts[i] if i < len(parts) else "" for i in range(len(headers))}
        rows.append(row)
    return meta, rows


def compile_script_to_scenes(script_path: Path) -> dict[str, Any]:
    """Compile script.md into a validated V2 scenes.json payload."""
    gcfg = load_config("global")["tts"]["gemini_voices"]
    meta, rows = parse_script_md(script_path)
    raw_scenes = []
    for idx, r in enumerate(rows, start=1):
        speaker = r.get("speaker", "Narrator")
        vinfo = gcfg.get(speaker, gcfg["Narrator"])
        raw_id = r.get("#") or r.get("id") or f"{idx:02d}"
        sid = f"{int(raw_id):02d}" if str(raw_id).isdigit() else str(raw_id)
        pa_raw = r.get("pauseafter") or r.get("pause_after") or "0.0"
        raw_scenes.append({
            "id": sid,
            "purpose": r.get("purpose") or None,
            "speaker": speaker,
            "voice": vinfo["voice"],
            "style": vinfo["style"],
            "line": r.get("line", ""),
            "action": r.get("action") or r.get("on screen", "Characters react on stage"),
            "background": r.get("background") or "Clean paper cut-out backdrop",
            "sfx": r.get("sfx") or "pop",
            "emotion": r.get("emotion") or None,
            "retention_purpose": r.get("retention") or "Maintain narrative tension",
            "pause_before": 0.0,
            "pause_after": float(pa_raw),
            "no_disclaimer": bool(meta.get("no_disclaimer", True)),
        })

    # Normalize optional Nones before migration
    for s in raw_scenes:
        if not s["purpose"]:
            s.pop("purpose")
        if not s["emotion"]:
            s.pop("emotion")

    compiled = migrate_scenes(
        raw_scenes,
        title=str(meta.get("title", script_path.parent.name)),
        mood=str(meta.get("mood", "upbeat_warm")),
    )
    validate_data(compiled, "scenes")
    return compiled
