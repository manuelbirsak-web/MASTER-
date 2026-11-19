import json
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator, FormatChecker


ROOT = Path(__file__).resolve().parents[1]
SCHEMAS = {
    "evidence": ROOT / "00_CORE" / "schemas" / "evidence-object.schema.json",
    "relationship": ROOT / "00_CORE" / "schemas" / "relationship-edge.schema.json",
    "work_item": ROOT / "00_CORE" / "schemas" / "governance-item.schema.json",
    "dependency": ROOT / "00_CORE" / "schemas" / "dependency-group.schema.json",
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
            "id": "DOC-0001", "type": "DOCUMENT", "version": "1.0.0",
            "status": "VERIFIED", "created_at": "2026-11-19T12:00:00Z",
            "provenance": {"source_refs": ["SRC-0001"]},
        },
        "relationship": {
            "id": "REL-0001", "type": "MENTIONS", "source_id": "DOC-0001",
            "target_id": "PERSON-0001", "status": "SUPPORTED",
            "evidence_refs": ["EVD-0001"], "rationale": "The document explicitly names the person.",
            "created_at": "2026-11-19T12:00:00Z",
            "provenance": {"source_refs": ["SRC-0001"], "actor": "reviewer", "recorded_at": "2026-11-19T12:00:00Z"},
        },
        "work_item": {
            "id": "DEV-0001", "type": "DEVELOPMENT", "title": "Review evidence relationship",
            "description": "Verify the candidate relationship against the original source.",
            "status": "OPEN", "priority": "HIGH", "created_at": "2026-11-19T12:00:00Z",
            "updated_at": "2026-11-19T12:00:00Z", "provenance": {"source_refs": ["SRC-0001"]},
            "history": [{"timestamp":"2026-11-19T12:00:00Z","actor":"system","from_status":None,"to_status":"OPEN","reason":"Item created"}],
        },
        "dependency": {
            "id":"DEP-0001","dependency_type":"TRANSCRIPTION","member_source_ids":["SRC-0001","SRC-0002"],
            "origin_source_ids":["SRC-0001"],"derivation_chain":["SRC-0001","SRC-0002"],
            "independence_assessment":"DEPENDENT","rationale":"The transcript derives from the original scan.",
            "created_at":"2026-11-19T12:00:00Z",
            "provenance":{"source_refs":["SRC-0001","SRC-0002"],"actor":"reviewer","recorded_at":"2026-11-19T12:00:00Z"},
        },
    }
    assert list(load_validator(name).iter_errors(samples[name])) == []


def test_claim_cannot_use_a_source_only_status():
    record = {
        "id":"CLM-0001","type":"CLAIM","version":"1.0.0","status":"VERIFIED",
        "created_at":"2026-11-19T12:00:00Z","provenance":{"source_refs":["SRC-0001"]},
    }
    assert list(load_validator("evidence").iter_errors(record))


def test_relationship_without_supporting_evidence_is_rejected():
    record = {
        "id":"REL-0002","type":"SAME_PERSON_AS","source_id":"PERSON-0001","target_id":"PERSON-0002",
        "status":"CANDIDATE","evidence_refs":[],"rationale":"No evidence supplied.",
        "created_at":"2026-11-19T12:00:00Z",
        "provenance":{"source_refs":["SRC-0001"],"actor":"reviewer","recorded_at":"2026-11-19T12:00:00Z"},
    }
    assert list(load_validator("relationship").iter_errors(record))


def test_work_item_cannot_close_without_completion_evidence():
    record = {
        "id":"DEV-0002","type":"DEVELOPMENT","title":"Missing evidence","description":"No completion proof.",
        "status":"CLOSED","priority":"MEDIUM","created_at":"2026-11-19T12:00:00Z",
        "updated_at":"2026-11-19T12:00:00Z","provenance":{"source_refs":["TASK-0001"]},
        "history":[{"timestamp":"2026-11-19T12:00:00Z","actor":"system","from_status":"OPEN","to_status":"CLOSED","reason":"Attempted close"}],
    }
    assert list(load_validator("work_item").iter_errors(record))


def test_relationship_schema_supports_superseded_and_requires_contested_evidence():
    validator = load_validator("relationship")
    base = {
        "id": "REL-0003", "type": "SAME_PERSON_AS", "source_id": "PERSON-0001",
        "target_id": "PERSON-0002", "evidence_refs": ["EVD-0001"],
        "rationale": "Identity comparison requires review.",
        "created_at": "2026-11-19T12:00:00Z",
        "provenance": {"source_refs": ["SRC-0001"], "actor": "reviewer", "recorded_at": "2026-11-19T12:00:00Z"},
    }
    superseded = {**base, "status": "SUPERSEDED"}
    assert list(validator.iter_errors(superseded)) == []
    contested_without_counter_evidence = {**base, "status": "CONTESTED"}
    assert list(validator.iter_errors(contested_without_counter_evidence))
    contested_with_counter_evidence = {**contested_without_counter_evidence, "contradicting_evidence_refs": ["EVD-0002"]}
    assert list(validator.iter_errors(contested_with_counter_evidence)) == []
