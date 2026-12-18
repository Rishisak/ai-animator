"""Stage 5: Animation stage scaffolding reusing shared templates/rig.js."""
import shutil
from pathlib import Path
from engine.common.config_loader import ROOT


def scaffold_video_build(project_dir: Path) -> Path:
    """Create minimal video_build/index.html referencing shared templates without copying rig.js."""
    vb = project_dir / "video_build"
    vb.mkdir(parents=True, exist_ok=True)
    shutil.copy2(ROOT / "templates" / "index.html", vb / "index.html")
    return vb
