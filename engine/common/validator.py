"""JSON Schema Draft 2020-12 validator for AI Animator 2.0 contracts."""
import argparse
import json
from pathlib import Path
from typing import Any
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parent.parent.parent
SCHEMAS_DIR = ROOT / "schemas"


class ValidationError(Exception):
    """Raised when a V2 contract fails schema validation."""


def load_schema(contract_name: str) -> dict[str, Any]:
    name = contract_name if contract_name.endswith(".schema.json") else f"{contract_name}.schema.json"
    schema_path = SCHEMAS_DIR / name
    if not schema_path.exists():
        raise FileNotFoundError(f"Schema not found: {schema_path}")
    return json.loads(schema_path.read_text(encoding="utf-8"))


def validate_data(data: Any, contract_name: str) -> None:
    schema = load_schema(contract_name)
    validator = Draft202012Validator(schema)
    errors = sorted(validator.iter_errors(data), key=lambda e: list(e.absolute_path))
    if errors:
        lines = []
        for err in errors[:10]:
            loc = ".".join(str(p) for p in err.absolute_path) or "<root>"
            lines.append(f"[{loc}] {err.message}")
        suffix = f" (+{len(errors) - 10} more)" if len(errors) > 10 else ""
        raise ValidationError(f"{contract_name} validation failed: " + "; ".join(lines) + suffix)


def validate_file(json_path: Path | str, contract_name: str) -> Any:
    path = Path(json_path)
    data = json.loads(path.read_text(encoding="utf-8"))
    validate_data(data, contract_name)
    return data


def main() -> None:
    ap = argparse.ArgumentParser(description="Validate a JSON file against a V2 schema.")
    ap.add_argument("contract", help="Schema name (e.g. scenes, voice_meta, platform_config)")
    ap.add_argument("file", help="Path to JSON file")
    args = ap.parse_args()
    validate_file(args.file, args.contract)
    print(f"PASS {args.file} matches {args.contract}.schema.json")


if __name__ == "__main__":
    main()
