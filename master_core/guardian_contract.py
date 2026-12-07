"""Final GUARDIAN release contract for MASTER vNext."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any


class GuardianContractBlocked(RuntimeError):
    """Raised when the final release contract is not satisfied."""


@dataclass(frozen=True)
class GuardianReleaseContract:
    contract_id: str = "MASTER-GUARDIAN-RELEASE"
    version: str = "1.0.0"

    def validate(self, state: Any) -> None:
        if state.artifact is None:
            raise GuardianContractBlocked("artifact_missing")
        task = state.task
        route = state.route
        if task.unresolved_questions:
            raise GuardianContractBlocked("unresolved_questions_present")
        if task.specification is None or not task.specification.locked:
            raise GuardianContractBlocked("specification_not_locked")
        if not task.specification.requirements or not task.specification.acceptance_criteria:
            raise GuardianContractBlocked("specification_incomplete")
        if not route.selected_skills:
            raise GuardianContractBlocked("skills_not_selected")
        if not route.selected_agents:
            raise GuardianContractBlocked("agents_not_selected")
        if not route.required_tools:
            raise GuardianContractBlocked("tools_not_selected")
        if not route.critic_required or not route.guardian_required:
            raise GuardianContractBlocked("mandatory_gate_disabled")
        required = {
            "validation_pass",
            "critic_pass",
            "guardian_release",
            "provenance_complete",
        }
        if getattr(task, "multimodal_required", False):
            if not any(e.get("stage") == "SOURCE_TRUTH" and e.get("status") == "PASS" for e in state.events):
                raise GuardianContractBlocked("source_truth_gate_not_pass")
        if set(route.release_conditions) != required:
            raise GuardianContractBlocked("release_conditions_incomplete_or_modified")
        if not state.validations or any(v.status != "PASS" for v in state.validations):
            raise GuardianContractBlocked("validation_not_pass")
        if state.critic is None or state.critic.status != "PASS":
            raise GuardianContractBlocked("critic_not_pass")
        if state.critic.reviewer in set(route.selected_agents):
            raise GuardianContractBlocked("critic_reviewer_overlaps_executor")
        if not state.critic.independence_basis.strip():
            raise GuardianContractBlocked("critic_independence_basis_missing")
