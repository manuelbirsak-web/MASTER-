import hashlib
import pytest

from master_core.source_truth import (
    ClaimRecord,
    ClaimStatus,
    ExecutionEvent,
    SourceRecord,
    SourceTruthBlocked,
    SubjectRelation,
    validate_claim,
    verify_bytes,
)


def source(relation=SubjectRelation.DIRECT_SUBJECT, **overrides):
    data = b"\xff\xd8\xfforiginal-passport-image"
    values = dict(
        source_id="SRC-B13323",
        uri="uploads/NL-HaCBG_1796_B13323.jpg",
        original_filename="NL-HaCBG_1796_B13323.jpg",
        size_bytes=len(data),
        mime_type="image/jpeg",
        sha256=hashlib.sha256(data).hexdigest(),
        relation=relation,
        locator="registration B13323, portrait field",
        relation_rationale="The record directly identifies the named passport applicant.",
        decoded=True,
        visually_inspected=True,
        semantic_match=True,
        width=1200,
        height=1600,
    )
    values.update(overrides)
    return data, SourceRecord(**values)


def test_direct_subject_image_can_be_displayed_after_all_checks():
    _, record = source()
    record.assert_primary_displayable()


@pytest.mark.parametrize("relation", [
    SubjectRelation.CONTEXTUAL_MENTION,
    SubjectRelation.UNRELATED,
    SubjectRelation.UNRESOLVED,
])
def test_unrelated_or_uncertain_image_is_rejected_as_primary(relation):
    _, record = source(relation=relation)
    with pytest.raises(SourceTruthBlocked):
        record.assert_primary_displayable()


def test_spouse_reference_requires_explicit_rationale_and_locator():
    _, record = source(relation=SubjectRelation.SPOUSE_REFERENCE, locator="", relation_rationale="")
    with pytest.raises(SourceTruthBlocked):
        record.assert_primary_displayable()


def test_image_without_visual_inspection_is_not_displayable():
    _, record = source(visually_inspected=False)
    with pytest.raises(SourceTruthBlocked):
        record.assert_primary_displayable()


def test_actual_bytes_must_match_registered_sha256_and_size():
    data, record = source()
    assert verify_bytes(data, record) == record.sha256
    with pytest.raises(SourceTruthBlocked):
        verify_bytes(data + b"substituted", record)


def test_action_claim_without_current_run_event_is_rejected():
    _, record = source()
    claim = ClaimRecord(
        claim_id="CL-1",
        text="The original scan was inspected.",
        status=ClaimStatus.FEIT,
        evidence_ids=(record.source_id,),
        locator="B13323 portrait field",
        method="visual inspection",
        reviewer="reviewer-1",
        timestamp="2026-11-21T20:00:00+01:00",
        action="inspected",
        run_id="RUN-1",
    )
    with pytest.raises(SourceTruthBlocked):
        validate_claim(claim, sources={record.source_id: record}, events=[])


def test_action_claim_with_successful_current_run_event_is_accepted():
    _, record = source()
    claim = ClaimRecord(
        claim_id="CL-2",
        text="The original scan was inspected.",
        status=ClaimStatus.FEIT,
        evidence_ids=(record.source_id,),
        locator="B13323 portrait field",
        method="visual inspection",
        reviewer="reviewer-1",
        timestamp="2026-11-21T20:00:00+01:00",
        action="inspected",
        run_id="RUN-2",
    )
    event = ExecutionEvent(
        run_id="RUN-2",
        event_id="EV-1",
        action="inspected",
        status="PASS",
        evidence_ref="sha256:" + record.sha256,
        timestamp="2026-11-21T20:00:00+01:00",
    )
    validate_claim(claim, sources={record.source_id: record}, events=[event])


def test_factual_claim_without_locator_or_method_is_rejected():
    _, record = source()
    claim = ClaimRecord(
        claim_id="CL-3",
        text="Applicant was born in Djokjakarta.",
        status=ClaimStatus.FEIT,
        evidence_ids=(record.source_id,),
        reviewer="reviewer-1",
        timestamp="2026-11-21T20:00:00+01:00",
    )
    with pytest.raises(SourceTruthBlocked):
        validate_claim(claim, sources={record.source_id: record}, events=[])
