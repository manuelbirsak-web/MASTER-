from pathlib import Path
import pytest

from master_core.execution_control import (
    ControlBlocked, ExecutionLedger, Workstream, WorkstreamState, verify_artifact
)


def test_release_requires_all_requirements_and_workstreams_evidenced():
    ledger = ExecutionLedger("RUN-1")
    ledger.register_requirement("R-1")
    ledger.add_workstream(Workstream("W-1", "publish image"))
    ledger.transition("W-1", WorkstreamState.READY)
    ledger.transition("W-1", WorkstreamState.RUNNING)
    ledger.transition("W-1", WorkstreamState.VALIDATING)
    ledger.transition("W-1", WorkstreamState.RELEASED, output_ref="site/image.jpg", evidence_ref="http:200")
    ledger.set_requirement("R-1", "PASS", "validation:1")
    ledger.assert_releasable()


def test_not_testable_requirement_blocks_release():
    ledger = ExecutionLedger("RUN-2")
    ledger.register_requirement("R-1")
    ledger.set_requirement("R-1", "NOT_TESTABLE", "")
    with pytest.raises(ControlBlocked):
        ledger.assert_releasable()


def test_workstream_dependencies_must_be_released():
    ledger = ExecutionLedger("RUN-3")
    ledger.add_workstream(Workstream("A", "source"))
    ledger.add_workstream(Workstream("B", "deploy", dependencies=("A",)))
    with pytest.raises(ControlBlocked):
        ledger.transition("B", WorkstreamState.READY)


def test_checkpoint_requires_resume_information():
    ledger = ExecutionLedger("RUN-4")
    with pytest.raises(ControlBlocked):
        ledger.checkpoint("BUILD", "", "commit:abc")
    ledger.checkpoint("BUILD", "verify images", "commit:abc")
    assert ledger.checkpoints[-1]["next_action"] == "verify images"


def test_artifact_integrity_checks_bytes_and_signature(tmp_path):
    target = tmp_path / "photo.jpg"
    target.write_bytes(b"\xff\xd8\xffpayload")
    record = verify_artifact(target, expected_size=10, expected_signature=b"\xff\xd8\xff")
    assert record["size"] == 10
    with pytest.raises(ControlBlocked):
        verify_artifact(target, expected_sha256="0" * 64)


def test_invalid_workstream_transition_is_blocked():
    ledger = ExecutionLedger("RUN-5")
    ledger.add_workstream(Workstream("W", "task"))
    with pytest.raises(ControlBlocked):
        ledger.transition("W", WorkstreamState.RELEASED, output_ref="x", evidence_ref="y")
