"""Non-destructive migration utilities from V1 (1.0.0) to V2 (2.0.0) contracts."""
from copy import deepcopy
from typing import Any
from .versioning import CURRENT_SCHEMA_VERSION, detect_schema_version


def _infer_purpose(idx: int, total: int) -> str:
    if idx == 0:
        return "hook"
    if idx == total - 1:
        return "cta"
    if idx == total - 2:
        return "resolution"
    if idx == 1:
        return "setup"
    if idx >= max(2, total - 3):
        return "twist"
    return "escalation" if idx % 2 else "conflict"


def _infer_emotion(speaker: str, line: str, action: str) -> str:
    blob = f"{line} {action}".lower()
    if any(k in blob for k in ("shock", "wait", "breach", "sweat", "alert", "lost", "open")):
        return "shocked"
    if any(k in blob for k in ("smug", "genius", "grin", "selfie")):
        return "smug"
    if any(k in blob for k in ("sad", "quit")):
        return "sad"
    if any(k in blob for k in ("proud", "point", "protect", "safe", "locked")):
        return "proud"
    if speaker == "Leo":
        return "happy"
    return "neutral"


def _infer_characters(speaker: str, action: str, emotion: str) -> list[dict[str, Any]]:
    blob = f"{speaker} {action}".lower()
    chars: list[dict[str, Any]] = []
    if "toby" in blob or speaker == "Toby":
        pose = "facepalm" if "facepalm" in blob else ("hold_phone" if "phone" in blob else "stand")
        chars.append({"who": "toby", "pose": pose, "expr": emotion if emotion != "neutral" else "shocked", "age": 22})
    if "leo" in blob or speaker == "Leo":
        pose = "sip_chai" if "chai" in blob else ("point" if "point" in blob else "stand")
        chars.append({"who": "leo", "pose": pose, "expr": emotion if emotion != "neutral" else "happy", "age": 22})
    if not chars:
        chars.append({"who": "leo", "pose": "stand", "expr": "happy", "age": 22})
    return chars


def migrate_scenes(
    payload: Any,
    *,
    title: str = "Untitled Story",
    mood: str = "upbeat_warm",
) -> dict[str, Any]:
    """Upgrade a V1 scenes list or V1 dict into a valid V2 scenes.json dict."""
    if isinstance(payload, dict) and detect_schema_version(payload).startswith("2."):
        return deepcopy(payload)

    raw_scenes = payload if isinstance(payload, list) else payload.get("scenes", [])
    total = max(1, len(raw_scenes))
    migrated: list[dict[str, Any]] = []

    for idx, sc in enumerate(raw_scenes):
        item = deepcopy(sc)
        raw_id = item.get("id", idx + 1)
        item["id"] = f"{int(raw_id):02d}" if isinstance(raw_id, int) or (isinstance(raw_id, str) and raw_id.isdigit()) else str(raw_id)
        speaker = item.get("speaker", "Narrator")
        line = item.get("line", "")
        action = item.get("action", "Character acts out beat")
        emotion = item.get("emotion") or _infer_emotion(speaker, line, action)

        item.setdefault("purpose", _infer_purpose(idx, total))
        item.setdefault("emotion", emotion)
        item.setdefault("retention_purpose", f"Advance beat {idx + 1}: {action[:80]}")
        item.setdefault("camera", {"type": "push_in", "zoom_from": 1.01, "zoom_to": 1.09})
        item.setdefault(
            "animation",
            {"characters": _infer_characters(speaker, action, emotion), "props": []},
        )
        item.setdefault(
            "caption_config",
            {"words_per_chunk": 3, "highlight_color": "#f6cf55", "offset_y": None},
        )
        item.setdefault(
            "timing",
            {
                "pause_before": float(item.get("pause_before", 0.0)),
                "pause_after": float(item.get("pause_after", 0.0)),
                "target_wps": 2.7,
            },
        )
        migrated.append(item)

    no_disc = any(bool(s.get("no_disclaimer")) for s in raw_scenes)
    return {
        "schema_version": CURRENT_SCHEMA_VERSION,
        "title": title,
        "mood": mood,
        "no_disclaimer": no_disc,
        "scenes": migrated,
    }


def migrate_voice_meta(payload: Any, *, tts_engine: str = "kokoro") -> dict[str, Any]:
    """Upgrade a V1 voice_meta.json dict into a valid V2 voice_meta.json dict."""
    data = deepcopy(payload)
    if detect_schema_version(data).startswith("2."):
        return data

    data["schema_version"] = CURRENT_SCHEMA_VERSION
    data.setdefault("tts_engine", tts_engine)
    data.setdefault("engine_consistency_verified", True)
    data.setdefault("audio_hashes", {})
    fps = int(data.get("fps", 30))
    if "total_frames" not in data and "frames" in data:
        data["total_frames"] = data["frames"]
    cur_f = 0
    for idx, sc in enumerate(data.get("scenes", [])):
        raw_id = sc.get("id", idx + 1)
        sc["id"] = f"{int(raw_id):02d}" if isinstance(raw_id, int) or (isinstance(raw_id, str) and raw_id.isdigit()) else str(raw_id)
        sc.setdefault("pause_before", 0.0)
        sc.setdefault("pause_after", 0.0)
        if "nframes" not in sc:
            sc["nframes"] = int(sc.get("frames", max(1, round(float(sc.get("dur", 1.0)) * fps))))
        if "f0" not in sc:
            sc["f0"] = cur_f
        if "f1" not in sc:
            sc["f1"] = sc["f0"] + int(sc["nframes"])
        cur_f = int(sc["f1"])
        if "voice_dur" not in sc:
            sc["voice_dur"] = max(0.1, round(float(sc.get("dur", 1.0)) - 0.15, 4))
        sc_t0 = float(sc.get("t0", 0.0))
        for w in sc.get("words", []):
            w.setdefault("gt0", round(sc_t0 + float(w.get("t0", 0.0)), 3))
            w.setdefault("gt1", round(sc_t0 + float(w.get("t1", 0.0)), 3))
    return data
