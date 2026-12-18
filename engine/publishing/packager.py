"""Stage 8: Generate Instagram Reels and YouTube Shorts publishing bundles (human approval required)."""
import json
import re
from pathlib import Path
from typing import Any
from engine.common.config_loader import load_config
from engine.common.versioning import CURRENT_SCHEMA_VERSION


def _slug_hashtags(topic: str, genre: str, max_tags: int) -> list[str]:
    base = {
        "personal_finance": ["#personalfinance", "#moneytips", "#financialfreedom", "#investing"],
        "tech_safety": ["#cybersecurity", "#onlinesafety", "#techhabits", "#digitalsecurity"],
        "smart_habits": ["#productivity", "#smartchoices", "#dailyhabits", "#mindset"],
        "explainer": ["#explained", "#learnsomethingnew", "#animatedstory", "#didyouknow"],
    }.get(genre, ["#shorts", "#animatedstory"])
    words = [w.lower() for w in re.findall(r"[a-zA-Z]{4,}", topic)]
    extra = [f"#{w}" for w in words if f"#{w}" not in base]
    return (base + extra)[:max_tags]


def package_publishing_bundles(
    project_dir: Path,
    *,
    platforms: tuple[str, ...] = ("instagram", "youtube"),
    require_qa_pass: bool = True,
) -> dict[str, Path]:
    """Write metadata.json and checklist.md per platform after verifying QA passed."""
    qa_path = project_dir / "qa_report.json"
    if require_qa_pass:
        if not qa_path.exists():
            raise RuntimeError("Publishing blocked: qa_report.json missing. Run Stage 7 QA first.")
        qa_data = json.loads(qa_path.read_text(encoding="utf-8"))
        if qa_data.get("overall_status") != "PASS":
            raise RuntimeError(f"Publishing blocked by QA failures: {qa_data.get('blocking_failures')}")

    scenes_data = json.loads((project_dir / "scenes.json").read_text(encoding="utf-8"))
    research_path = project_dir / "research.json"
    research = json.loads(research_path.read_text(encoding="utf-8")) if research_path.exists() else {}

    title = scenes_data.get("title", project_dir.name)
    hook = scenes_data["scenes"][0]["line"]
    genre = research.get("genre", "explainer")
    topic = research.get("topic", title)
    outputs: dict[str, Path] = {}

    for plat in platforms:
        pcfg = load_config(plat)
        exp_dir = project_dir / pcfg["export"]["subdir"]
        exp_dir.mkdir(parents=True, exist_ok=True)

        if plat == "youtube":
            raw_title = f"{title} #Shorts" if pcfg["export"].get("include_shorts_tag") else title
            plat_title = raw_title[:int(pcfg["export"].get("max_title_chars", 100))]
            hashtags = _slug_hashtags(topic, genre, 6)
            caption = f"{hook}\n\n{title} — short animated breakdown.\n\n{' '.join(hashtags)}"
        else:
            plat_title = title
            hashtags = _slug_hashtags(topic, genre, int(pcfg["export"].get("max_hashtags", 8)))
            caption = f"{hook}\n\nSave this for later.\n\n{' '.join(hashtags)}"

        meta = {
            "schema_version": CURRENT_SCHEMA_VERSION,
            "platform": plat,
            "title": plat_title,
            "description": caption,
            "hashtags": hashtags,
            "video_file": str((exp_dir / pcfg["export"]["filename"]).relative_to(project_dir)).replace("\\", "/"),
            "cover_file": str((exp_dir / pcfg["export"]["cover_filename"]).relative_to(project_dir)).replace("\\", "/"),
            "requires_human_approval": bool(pcfg["export"].get("requires_human_approval", True)),
            "approved_for_publish": False,
        }
        meta_path = exp_dir / pcfg["export"]["metadata_filename"]
        meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")

        checklist = "\n".join([
            f"# Publishing Checklist — {pcfg['display_name']}",
            "",
            f"- **Title:** {plat_title}",
            f"- **Video:** `{meta['video_file']}`",
            f"- **Cover:** `{meta['cover_file']}`",
            "- [ ] Verified `qa_report.json` overall_status is `PASS`",
            "- [ ] Visually inspected `qa_sheet.jpg` and cover frame",
            "- [ ] Listened to audio export by ear (voice clarity, music ducking, SFX)",
            "- [ ] Human sign-off before manual upload (`approved_for_publish`)",
            "",
        ])
        chk_path = exp_dir / pcfg["export"]["checklist_filename"]
        chk_path.write_text(checklist, encoding="utf-8")
        outputs[plat] = meta_path

    return outputs
