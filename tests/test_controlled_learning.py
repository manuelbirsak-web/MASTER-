import pytest

from master_core.controlled_learning import (
    ControlledLearningBlocked,
    ControlledLearningContract,
    LearningProposal,
)


def _proposal(target="SKILL"):
    return LearningProposal(
        proposal_id="LP-001",
        source_run_digest="abc123",
        target=target,
        change_type="IMPROVEMENT_CANDIDATE",
        rationale="Observed recurring validation friction.",
        evidence_refs=("validation:PASS", "critic:PASS", "observability:PASS"),
        acceptance_criteria=("candidate passes full change control",),
    )


def test_learning_proposal_is_ready_for_change_control_only():
    result = ControlledLearningContract().approve_for_review(_proposal())
    assert result["status"] == "READY_FOR_CHANGE_CONTROL"
    assert result["mutation_executed"] is False


def test_learning_blocks_mutation_request():
    proposal = _proposal()
    proposal = LearningProposal(**{**proposal.__dict__, "mutation_requested": True})
    with pytest.raises(ControlledLearningBlocked, match="automatic_mutation_prohibited"):
        ControlledLearningContract().validate(proposal)


def test_learning_blocks_protected_governance_target():
    with pytest.raises(ControlledLearningBlocked, match="protected_governance_target"):
        ControlledLearningContract().validate(_proposal("GOVERNANCE"))


def test_learning_requires_evidence():
    proposal = _proposal()
    proposal = LearningProposal(**{**proposal.__dict__, "evidence_refs": ()})
    with pytest.raises(ControlledLearningBlocked, match="learning_evidence_missing"):
        ControlledLearningContract().validate(proposal)


def test_learning_requires_acceptance_criteria():
    proposal = _proposal()
    proposal = LearningProposal(**{**proposal.__dict__, "acceptance_criteria": ()})
    with pytest.raises(ControlledLearningBlocked, match="learning_acceptance_criteria_missing"):
        ControlledLearningContract().validate(proposal)
