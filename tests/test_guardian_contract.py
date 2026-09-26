import pytest

from master_core.guardian_contract import GuardianContractBlocked, GuardianReleaseContract
from master_core.vnext_runtime import CriticRecord, EvidenceRecord, ExecutionState, Route, Specification, Status, Task, ValidationRecord


def _state(*, conditions=(
    "validation_pass", "critic_pass", "guardian_release", "provenance_complete"
), tools=("MASTER-TOOL-GENERAL",), agents=("MASTER-SPECIALIST-GENERAL",), reviewer="MASTER.CRITIC", basis="separate-role"):
    task = Task(
        "T", "objective",
        required_evidence=("E-1",),
        evidence=(EvidenceRecord("E-1", "S-1", "VERIFIED", "source"),),
        specification=Specification("SPEC-1", "1.0", ("R-1",), ("accept",)),
    )
    route = Route("T", "objective", (), ("E-1",), (), ("SKILL",), agents, tools, ("EXECUTE",), ("VALIDATE",), True, True, conditions)
    state = ExecutionState(task=task, route=route, status=Status.GUARDIAN_REVIEW, artifact={"ok": True})
    state.validations = [ValidationRecord("R-1", "PASS", "accept", "accept")]
    state.critic = CriticRecord("PASS", reviewer=reviewer, independence_basis=basis)
    return state


def test_guardian_accepts_complete_release_contract():
    GuardianReleaseContract().validate(_state())


def test_guardian_blocks_modified_release_conditions():
    with pytest.raises(GuardianContractBlocked):
        GuardianReleaseContract().validate(_state(conditions=("validation_pass",)))


def test_guardian_blocks_missing_tools():
    with pytest.raises(GuardianContractBlocked):
        GuardianReleaseContract().validate(_state(tools=()))


def test_guardian_blocks_critic_overlap():
    with pytest.raises(GuardianContractBlocked):
        GuardianReleaseContract().validate(_state(reviewer="MASTER-SPECIALIST-GENERAL"))
