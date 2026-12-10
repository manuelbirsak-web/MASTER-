"""Provider-neutral runtime adapter contract for MASTER vNext."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable, Mapping, Sequence

from .legal_references import LegalLookup
from .host_adapter import HostInvocation, MasterHostAdapter
from .runtime_registry import RuntimeDescriptor, RuntimeRegistry


class RuntimeAdapterBlocked(RuntimeError):
    """Raised when a runtime adapter violates the canonical host contract."""


@dataclass(frozen=True)
class RuntimeAdapterContract:
    contract_id: str = "MASTER-CROSS-RUNTIME"
    version: str = "1.0.0"

    def validate(self, descriptor: RuntimeDescriptor) -> None:
        if descriptor.adapter_contract != "MASTER-HOST-ADAPTER-vNext":
            raise RuntimeAdapterBlocked("runtime_host_contract_invalid")
        if descriptor.governance_override_allowed:
            raise RuntimeAdapterBlocked("runtime_governance_override_prohibited")
        if descriptor.status != "RELEASED":
            raise RuntimeAdapterBlocked("runtime_not_released")


class CanonicalRuntimeAdapter:
    """Normalizes a provider request and delegates execution to canonical MASTER."""

    def __init__(
        self,
        *,
        runtime: RuntimeDescriptor,
        runtime_registry: RuntimeRegistry,
        execute: Callable[[Any], Any],
        validate: Callable[[Any], Sequence[Any]],
        critic: Callable[[Any], Any],
    ) -> None:
        RuntimeAdapterContract().validate(runtime)
        runtime_registry.resolve(runtime.runtime_id)
        self.runtime = runtime
        self._host = MasterHostAdapter(
            execute=execute,
            validate=validate,
            critic=critic,
        )

    def invoke(
        self,
        *,
        task_id: str,
        task: str,
        evidence: Sequence[Any],
        specification: Mapping[str, Any],
        constraints: Sequence[str] = (),
        unresolved_questions: Sequence[str] = (),
        required_skills: Sequence[str] = (),
        required_agents: Sequence[str] = (),
        required_capabilities: Sequence[str] = (),
        required_tools: Sequence[str] = (),
        required_tool_capabilities: Sequence[str] = (),
        legal_lookup: LegalLookup | None = None,
    ):
        return self._host.invoke(
            HostInvocation(
                task_id=task_id,
                task=task,
                evidence=evidence,
                specification=specification,
                constraints=constraints,
                unresolved_questions=unresolved_questions,
                required_skills=required_skills,
                required_agents=required_agents,
                required_capabilities=required_capabilities,
                required_tools=required_tools,
                required_tool_capabilities=required_tool_capabilities,
                provider_id=self.runtime.provider_id,
                legal_lookup=legal_lookup,
            )
        )
