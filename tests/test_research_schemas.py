import json
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator, FormatChecker


ROOT = Path(__file__).resolve().parents[1]
SCHEMAS = {
    "evidence": ROOT / "00_CORE" / "schemas" / "evidence-object.schema.json",
    "relationship": ROOT / "00_CORE" / "schemas" / "relationship-edge.schema.json",
    "work_item": ROOT / "00_CORE" / "schemas" / "governance-item.schema.json",
}


def load_validator(name):
    schema = json.loads(SCHEMAS[name].read_text(encoding="utf-8"))
    Draft202012Validator.check_schema(schema)
    return Draft202012Validator(schema, format_checker=FormatChecker())


def test_all_new_schemas_are_valid_json_schema():
    for name in SCHEMAS:
        load_validator(name)


@pytest.mark.parametrize("name", list(SCHEMAS))
def test_each_schema_accepts_a_minimal_traceable_record(name):
    samples = {
        "evidence": {
            "id": "DOC-0001",
            "type": "DOCUMENT",
            "version": "1.0.0",
            "status": "VERIFIED",
            "created_at": "2026-11-19T12:00:00Z",
            "provenance": {"source_refs": ["SRC-0001"]},
        },
        "relationship": {
            "id": "REL-0001",
            "type": "MENTIONS",
            "source_id": "DOC-0001",
            "target_id": "PERSON-0001",
            "status": "SUPPORTED",
            "evidence_refs": ["EVD-0001"],
            "rationale": "The document explicitly names the person.",
            "created_at": "2026-11-19T12:00:00Z",
            "provenance": {
                "source_refs": ["SRC-0001"],
                "actor": "reviewer",
                "recorded_at": "2026-11-19T12:00:00Z",
            },
        },
        "work_item": {
            "id": "DEV-0001",
            "type": "DEVELOPMENT",
            "title": "Review evidence relationship",
            "description": "Verify the candidate relationship against the original source.",
            "status": "OPEN",
            "priority": "HIGH",
            "created_at": "2026-11-19T12:00:00Z",
            "updated_at": "2026-11-19T12:00:00Z",
            "provenance": {"source_refs": ["SRC-0001"]},
            "history": [],
        },
    }
    assert list(load_validator(name).iter_errors(samples[name])) == []


def test_relationship_without_supporting_evidence_is_rejected():
    record = {
        "id": "REL-0002",
        "type": "SAME_PERSON_AS",
        "source_id": "PERSON-0001",
        "target_id": "PERSON-0002",
        "status": "CANDIDATE",
        "evidence_refs": [],
        "rationale": "No evidence supplied.",
        "created_at": "2026-11-19T12:00:00Z",
        "provenance": {
            "source_refs": ["SRC-0001"],
            "actor": "reviewer",
            "recorded_at": "2026-11-19T12:00:00Z",
        },
    }
    assert list(load_validator("relationship").iter_errors(record))


def test_work_item_without_status_history_is_rejected():
    record = {
        "id": "DEV-0002",
        "type": "DEVELOPMENT",
        "title": "Missing history",
        "description": "This record omits the required audit history.",
        "status": "OPEN",
        "priority": "MEDIUM",
        "created_at": "2026-11-19T12:00:00Z",
        "updated_at": "2026-11-19T12:00:00Z",
        "provenance": {"source_refs": ["TASK-0001"]},
    }
    assert list(load_validator("work_item").iter_errors(record))
