"""Controlled Learning contract for MASTER vNext."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Mapping, Sequence


class ControlledLearningBlocked(RuntimeError):
    """Raised when a learning proposal would mutate governance without control."""


@dataclass(frozen=True)
class LearningProposal:
    proposal_id: str
    source_run_digest: str
    target: str
    change_type: str
    rationale: str
    evidence_refs: tuple[str, ...]
    acceptance_criteria: tuple[str, ...]
    status: str = "PROPOSED"
    mutation_requested: bool = False


class ControlledLearningContract:
    contract_id = "MASTER-CONTROLLED-LEARNING"
    version = "1.0.0"

    def validate(self, proposal: LearningProposal) -> None:
        if not proposal.proposal_id.strip():
            raise ControlledLearningBlocked("proposal_id_missing")
        if not proposal.source_run_digest.strip():
            raise ControlledLearningBlocked("source_run_digest_missing")
        if not proposal.target.strip():
            raise ControlledLearningBlocked("target_missing")
        if not proposal.change_type.strip():
            raise ControlledLearningBlocked("change_type_missing")
        if not proposal.rationale.strip():
            raise ControlledLearningBlocked("rationale_missing")
        if not proposal.evidence_refs:
            raise ControlledLearningBlocked("learning_evidence_missing")
        if not proposal.acceptance_criteria:
            raise ControlledLearningBlocked("learning_acceptance_criteria_missing")
        if proposal.status != "PROPOSED":
            raise ControlledLearningBlocked("learning_proposal_status_must_be_PROPOSED")
        if proposal.mutation_requested:
            raise ControlledLearningBlocked("automatic_mutation_prohibited")

        # Governance artifacts may only become candidates for review, never
        # automatically editable targets.
        protected = ("MASTER_CORE", "GOVERNANCE", "POLICY", "INVARIANT", "RELEASE_GATE")
        if proposal.target.upper() in protected:
            raise ControlledLearningBlocked(
                f"protected_governance_target_requires_change_control:{proposal.target}"
            )

    def approve_for_review(self, proposal: LearningProposal) -> Mapping[str, object]:
        self.validate(proposal)
        return {
            "proposal_id": proposal.proposal_id,
            "status": "READY_FOR_CHANGE_CONTROL",
            "mutation_executed": False,
            "requires": (
                "EVIDENCE",
                "SPECIFICATION",
                "IMPLEMENTATION",
                "VALIDATION",
                "CRITIC",
                "GUARDIAN",
                "RELEASE",
            ),
        }


def validate_learning_proposal(proposal: LearningProposal) -> None:
    ControlledLearningContract().validate(proposal)
