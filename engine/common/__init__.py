"""Shared schema validation, versioning, and migration helpers."""
from typing import Any

_EXPORTS = {
    "CURRENT_SCHEMA_VERSION": ("versioning", "CURRENT_SCHEMA_VERSION"),
    "detect_schema_version": ("versioning", "detect_schema_version"),
    "is_compatible_major": ("versioning", "is_compatible_major"),
    "ValidationError": ("validator", "ValidationError"),
    "load_schema": ("validator", "load_schema"),
    "validate_data": ("validator", "validate_data"),
    "validate_file": ("validator", "validate_file"),
    "migrate_scenes": ("migrations", "migrate_scenes"),
    "migrate_voice_meta": ("migrations", "migrate_voice_meta"),
}

__all__ = list(_EXPORTS.keys())


def __getattr__(name: str) -> Any:
    if name in _EXPORTS:
        mod_name, attr = _EXPORTS[name]
        mod = __import__(f"{__name__}.{mod_name}", fromlist=[attr])
        return getattr(mod, attr)
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
