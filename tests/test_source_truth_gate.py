import hashlib

import pytest

from master_core import (
    CriticRecord, EvidenceRecord, MasterOrchestrator, Specification, Status,
    Task, ValidationRecord,
)
from master_core.source_truth import SourceRecord, SubjectRelation, SourceTruthBlocked


def _source(relation=SubjectRelation.DIRECT_SUBJECT):
    payload = b"\xff\xd8\xfforiginal-image"
    record = SourceRecord(
        source_id="SRC-1",
        uri="uploads/original.jpg",
        original_filename="original.jpg",
        size_bytes=len(payload),
        mime_type="image/jpeg",
        sha256=hashlib.sha256(payload).hexdigest(),
        relation=relation,
        locator="record B13323 / portrait field",
        relation_rationale="Exact source record identifies the subject.",
        decoded=True,
        visually_inspected=True,
        semantic_match=True,
        width=100,
        height=150,
    )
    return payload, record


def _runtime():
    return MasterOrchestrator(
        executor=lambda state: {"ok": True},
        validator=lambda state: [ValidationRecord(
            "R-1", "PASS", "artifact", "artifact", ("artifact:sha256",)
        )],
        critic=lambda state: CriticRecord("PASS"),
    )


def _task(**overrides):
    values = dict(
        task_id="T-SOURCE-1",
        objective="validate primary evidence",
        required_evidence=("E-1",),
        evidence=(EvidenceRecord("E-1", "S-1", "VERIFIED"),),
        specification=Specification("SPEC-1", "1.0", ("R-1",), ("R-1 passes",)),
    )
    values.update(overrides)
    return Task(**values)


def test_multimodal_task_without_source_registry_blocks_before_executor():
    called = []
    runtime = MasterOrchestrator(
        executor=lambda state: called.append(True) or {"ok": True},
        validator=lambda state: [ValidationRecord("R-1", "PASS", "x", "x", ("e",))],
        critic=lambda state: CriticRecord("PASS"),
    )
    with pytest.raises(Exception, match="source registry"):
        runtime.run(_task(multimodal_required=True))
    assert called == []


def test_unrelated_source_is_blocked_before_executor():
    payload, record = _source(SubjectRelation.UNRELATED)
    called = []
    runtime = MasterOrchestrator(
        executor=lambda state: called.append(True) or {"ok": True},
        validator=lambda state: [ValidationRecord("R-1", "PASS", "x", "x", ("e",))],
        critic=lambda state: CriticRecord("PASS"),
    )
    with pytest.raises(Exception, match="Source/claim truth gate blocked"):
        runtime.run(_task(
            multimodal_required=True,
            source_records=(record,),
            source_bytes={record.source_id: payload},
        ))
    assert called == []


def test_multimodal_release_requires_verified_original_bytes_and_guardian_gate():
    payload, record = _source()
    state = _runtime().run(_task(
        multimodal_required=True,
        source_records=(record,),
        source_bytes={record.source_id: payload},
    ))
    assert state.status is Status.RELEASED
    assert any(e["stage"] == "SOURCE_TRUTH" and e["status"] == "PASS" for e in state.events)


def test_substituted_source_bytes_block_before_executor():
    payload, record = _source()
    called = []
    runtime = MasterOrchestrator(
        executor=lambda state: called.append(True) or {"ok": True},
        validator=lambda state: [ValidationRecord("R-1", "PASS", "x", "x", ("e",))],
        critic=lambda state: CriticRecord("PASS"),
    )
    with pytest.raises(Exception, match="Source/claim truth gate blocked"):
        runtime.run(_task(
            multimodal_required=True,
            source_records=(record,),
            source_bytes={record.source_id: payload + b"tampered"},
        ))
    assert called == []
