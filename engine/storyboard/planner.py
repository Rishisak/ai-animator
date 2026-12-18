"""Stage 3: Build deterministic storyboard.json from scenes.json and animation profiles."""
from typing import Any
from engine.common.config_loader import load_config
from engine.common.validator import validate_data
from engine.common.versioning import CURRENT_SCHEMA_VERSION

_PALETTES = [
    ("#171f3b", "rgba(255,255,255,0.065)"),
    ("#f4ebd7", "rgba(224,180,95,0.16)"),
    ("#e2f2e8", "rgba(57,116,63,0.12)"),
    ("#fbefcf", "rgba(236,146,59,0.14)"),
    ("#2b2029", "rgba(232,74,67,0.16)"),
    ("#d7f0eb", "rgba(29,113,106,0.12)"),
]


def build_storyboard(scenes_data: dict[str, Any], *, seed: int = 42) -> dict[str, Any]:
    aprofiles = load_config("animation_profiles")
    cam_presets = aprofiles["camera_presets"]
    transitions = aprofiles["transitions"]
    char_defs = aprofiles["characters"]

    board_scenes: list[dict[str, Any]] = []
    scenes = scenes_data.get("scenes", [])
    for idx, sc in enumerate(scenes):
        sid = sc["id"]
        purpose = sc.get("purpose", "setup")
        preset_name = "dramatic_punch" if purpose in ("twist", "conflict") else ("gentle_drift" if purpose == "resolution" else "steady_push")
        cam_p = cam_presets[preset_name]
        tr_type = "none" if idx == 0 else ("match_cut" if purpose == "cta" else ("paper_tear" if purpose in ("twist", "conflict") else "paper_swipe"))
        tr_frames = transitions[tr_type]["frames"]

        chars_in = sc.get("animation", {}).get("characters", [{"who": "leo", "pose": "stand", "expr": "happy", "age": 22}])
        placed_chars: list[dict[str, Any]] = []
        count = len(chars_in)
        for ci, ch in enumerate(chars_in):
            who = ch.get("who", "leo").lower()
            default_sc = char_defs.get(who, {}).get("default_scale", 0.90)
            if count == 1:
                cx = 300 if sc.get("animation", {}).get("props") else 520
            else:
                cx = 330 + ci * 410
            placed_chars.append({
                "who": who,
                "x": cx,
                "y": 1035,
                "scale": default_sc,
                "pose": ch.get("pose", "stand"),
                "expr": ch.get("expr", "happy"),
                "age": int(ch.get("age", 22)),
            })

        bg_col, accent = _PALETTES[idx % len(_PALETTES)]
        board_scenes.append({
            "scene_id": sid,
            "layers": {
                "background": {"palette": bg_col, "accent": accent, "parallax_speed": 90},
                "characters": placed_chars,
                "foreground": {"particles": 16, "props": sc.get("animation", {}).get("props", [])},
            },
            "camera": {
                "preset": preset_name,
                "shake_amp": 2.5 if purpose == "twist" else 0.0,
                "pan_px": [cam_p["pan_x"], cam_p["pan_y"]],
            },
            "visual_focus": sc.get("action", "Character action"),
            "transition_in": {"type": tr_type, "frames": tr_frames},
            "motion_events": [
                {"at_norm": 0.15, "kind": "entrance", "target": "props_and_tag"},
                {"at_norm": 0.55, "kind": "beat", "target": placed_chars[0]["who"]},
            ],
        })

    payload = {
        "schema_version": CURRENT_SCHEMA_VERSION,
        "seed": seed,
        "scenes": board_scenes,
    }
    validate_data(payload, "storyboard")
    return payload
