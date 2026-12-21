"""JSON Schema (Draft 7) validation for parts, spec, and hidden spec files."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from jsonschema import Draft7Validator

SCHEMAS_DIR = Path(__file__).resolve().parents[2] / "schemas"


def load_schema(name: str) -> dict[str, Any]:
    path = SCHEMAS_DIR / f"{name}.schema.json"
    return json.loads(path.read_text(encoding="utf-8"))


def validate_payload(payload: dict[str, Any], schema_name: str) -> list[str]:
    validator = Draft7Validator(load_schema(schema_name))
    errors = sorted(validator.iter_errors(payload), key=lambda err: list(err.path))
    return [
        f"{'.'.join(str(p) for p in err.path) or '<root>'}: {err.message}"
        for err in errors
    ]


def validate_file(path: Path, schema_name: str) -> list[str]:
    payload = json.loads(path.read_text(encoding="utf-8"))
    return validate_payload(payload, schema_name)
