"""Central loader for V2 JSON configuration files under config/."""
import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent.parent
CONFIG_DIR = ROOT / "config"


def load_config(name: str) -> dict[str, Any]:
    fname = name if name.endswith(".json") else f"{name}.json"
    path = CONFIG_DIR / fname
    if not path.exists():
        raise FileNotFoundError(f"Config not found: {path}")
    return json.loads(path.read_text(encoding="utf-8"))
