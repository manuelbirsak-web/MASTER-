import json
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker


ROOT = Path(__file__).resolve().parents[1]
SCHEMA_PATH = ROOT / "00_CORE" / "schemas" / "object.schema.json"


def load_schema():
    with SCHEMA_PATH.open("r", encoding="utf-8") as file:
        return json.load(file)


def test_object_schema_is_valid():
    schema = load_schema()

    Draft202012Validator.check_schema(schema)


def test_valid_object_is_accepted():
    schema = load_schema()
    validator = Draft202012Validator(schema)

    valid_object = {
        "id": "TASK-0001",
        "type": "TASK",
        "version": "0.1.0",
        "status": "active",
        "created_at": "2026-09-12T00:00:00Z",
        "provenance": {
            "source_refs": [
                "SOURCE-0001"
            ]
        }
    }

    errors = list(validator.iter_errors(valid_object))

    assert errors == []


def test_missing_provenance_is_rejected():
    schema = load_schema()
    validator = Draft202012Validator(schema)

    invalid_object = {
        "id": "TASK-0001",
        "type": "TASK",
        "version": "0.1.0",
        "status": "active",
        "created_at": "2026-09-12T00:00:00Z"
    }

    errors = list(validator.iter_errors(invalid_object))

    assert errors
def test_invalid_object_type_is_rejected():
    schema = load_schema()
    validator = Draft202012Validator(schema)

    invalid_object = {
        "id": "INVALID-0001",
        "type": "NOT_A_MASTER_OBJECT",
        "version": "0.1.0",
        "status": "active",
        "created_at": "2026-09-12T00:00:00Z",
        "provenance": {
            "source_refs": [
                "SOURCE-0001"
            ]
        }
    }

    errors = list(validator.iter_errors(invalid_object))

    assert errors
def test_empty_provenance_source_refs_is_rejected():
    schema = load_schema()
    validator = Draft202012Validator(schema)

    invalid_object = {
        "id": "TASK-0002",
        "type": "TASK",
        "version": "0.1.0",
        "status": "active",
        "created_at": "2026-09-12T00:00:00Z",
        "provenance": {
            "source_refs": []
        }
    }

    errors = list(validator.iter_errors(invalid_object))

    assert errors
def test_unknown_property_is_rejected():
    schema = load_schema()
    validator = Draft202012Validator(schema)

    invalid_object = {
        "id": "TASK-0003",
        "type": "TASK",
        "version": "0.1.0",
        "status": "active",
        "created_at": "2026-09-12T00:00:00Z",
        "provenance": {
            "source_refs": [
                "SOURCE-0001"
            ]
        },
        "unexpected_field": "must not be accepted"
    }

    errors = list(validator.iter_errors(invalid_object))

    assert errors
def test_invalid_created_at_is_rejected():
    schema = load_schema()
    validator = Draft202012Validator(
        schema,
        format_checker=Draft202012Validator.FORMAT_CHECKER,
    )

    invalid_object = {
        "id": "TASK-0004",
        "type": "TASK",
        "version": "0.1.0",
        "status": "active",
        "created_at": "not-a-date",
        "provenance": {
            "source_refs": [
                "SOURCE-0001"
            ]
        }
    }

    errors = list(validator.iter_errors(invalid_object))

    assert errors
