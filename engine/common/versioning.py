"""Semantic schema version constants and compatibility helpers."""
from typing import Any

CURRENT_SCHEMA_VERSION = "2.0.0"
V1_SCHEMA_VERSION = "1.0.0"


def detect_schema_version(payload: Any) -> str:
    """Return declared schema_version or '1.0.0' for unversioned V1 payloads."""
    if isinstance(payload, dict) and isinstance(payload.get("schema_version"), str):
        return payload["schema_version"].strip()
    return V1_SCHEMA_VERSION


def parse_semver(version: str) -> tuple[int, int, int]:
    parts = version.strip().split(".")
    if len(parts) != 3 or not all(p.isdigit() for p in parts):
        raise ValueError(f"Invalid semantic schema version: {version!r}")
    return int(parts[0]), int(parts[1]), int(parts[2])


def is_compatible_major(version: str, target_major: int = 2) -> bool:
    major, _, _ = parse_semver(version)
    return major == target_major
