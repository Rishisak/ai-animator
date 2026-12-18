#!/usr/bin/env python3
"""CLI wrapper to import analytics CSV/JSON exports into a project's performance.json."""
import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from engine.analytics import import_metrics_file


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--file", required=True, help="Path to JSON or CSV metrics file")
    ap.add_argument("--platform", default="youtube", choices=["instagram", "youtube"])
    ap.add_argument("--video-id", default="vid-001")
    ap.add_argument("--published-at", default="2026-12-18T00:00:00Z")
    ap.add_argument("--views", type=int, default=0)
    ap.add_argument("--avg-dur", type=float, default=0.0)
    ap.add_argument("--avg-pct", type=float, default=0.0)
    args = ap.parse_args()

    proj = Path(args.project)
    if not proj.is_absolute():
        proj = ROOT / proj
    out = import_metrics_file(
        proj,
        Path(args.file),
        platform=args.platform,
        video_id=args.video_id,
        published_at=args.published_at,
        views=args.views,
        avg_view_duration_sec=args.avg_dur,
        avg_percentage_viewed=args.avg_pct,
    )
    print(f"Wrote {out}")


if __name__ == "__main__":
    main()
