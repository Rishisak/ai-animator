"""Python subprocess wrapper for engine/rendering/render.mjs."""
import subprocess as sp
from pathlib import Path
from engine.common.config_loader import ROOT


def render_platforms(
    project_dir: Path,
    *,
    platforms: tuple[str, ...] = ("instagram", "youtube"),
    workers: int = 4,
    force: bool = False,
) -> None:
    cmd = [
        "node",
        str(ROOT / "engine" / "rendering" / "render.mjs"),
        "--project",
        str(project_dir),
        "--platforms",
        ",".join(platforms),
        "--workers",
        str(workers),
    ]
    if force:
        cmd.append("--force")
    sp.run(cmd, cwd=str(ROOT), check=True)
