"""Independent CRITIC review contract for MASTER vNext."""
from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from .vnext_runtime import CriticRecord, Route


class CriticContractBlocked(RuntimeError):
    """Raised when CRITIC independence cannot be established."""


@dataclass(frozen=True)
class IndependentCriticContract:
    contract_id: str = "MASTER-CRITIC-INDEPENDENCE"
    version: str = "1.0.0"
    require_distinct_reviewer: bool = True
    require_independence_basis: bool = True

    def validate(self, record: "CriticRecord", route: "Route") -> None:
        reviewer = record.reviewer.strip()
        basis = record.independence_basis.strip()
        if record.status != "PASS":
            raise CriticContractBlocked("CRITIC result is not PASS.")
        if self.require_distinct_reviewer and reviewer in set(route.selected_agents):
            raise CriticContractBlocked(
                f"CRITIC reviewer overlaps executing Agent: {reviewer}"
            )
        if self.require_independence_basis and not basis:
            raise CriticContractBlocked("CRITIC independence basis is missing.")
        if not reviewer:
            raise CriticContractBlocked("CRITIC reviewer identity is missing.")


def validate_critic_independence(
    record: "CriticRecord",
    selected_agents: tuple[str, ...],
    contract: IndependentCriticContract | None = None,
) -> None:
    from .vnext_runtime import Route
    route = Route(
        task_id="CRITIC-CONTRACT",
        objective="validate",
        constraints=(),
        required_evidence=(),
        unresolved_questions=(),
        selected_skills=(),
        selected_agents=tuple(selected_agents),
        required_tools=(),
        execution_plan=(),
        validation_plan=(),
    )
    (contract or IndependentCriticContract()).validate(record, route)
