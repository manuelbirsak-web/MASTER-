"""GitHub Copilot host adapter for MASTER vNext.

Copilot is an execution provider. This module normalizes Copilot-originated
requests into the canonical MASTER HostInvocation contract; it does not create
a second governance system.
"""
from __future__ import annotations

from .legal_references import LegalLookup

from dataclasses import dataclass
from typing import Any, Callable, Mapping, Sequence

from .runtime_adapter import CanonicalRuntimeAdapter
from .runtime_registry import RuntimeDescriptor, RuntimeRegistry
from .vnext_runtime import CriticRecord, ValidationRecord

@dataclass(frozen=True)
class CopilotInvocation:
    task_id: str
    prompt: str
    evidence: Sequence[Any]
    specification: Mapping[str, Any]
    constraints: Sequence[str] = ()
    unresolved_questions: Sequence[str] = ()
    required_skills: Sequence[str] = ()
    legal_lookup: LegalLookup | None = None

class CopilotMasterAdapter:
    PROVIDER_ID = "github-copilot"
    MASTER_CONTRACT = "MASTER-HOST-ADAPTER-vNext"

    def __init__(
        self,
        *,
        execute: Callable[[Any], Any],
        validate: Callable[[Any], Sequence[ValidationRecord]],
        critic: Callable[[Any], CriticRecord],
    ) -> None:
        runtime = RuntimeDescriptor(
            "GITHUB-COPILOT", "1.0.0", "RELEASED", self.PROVIDER_ID,
            capabilities=("agent-execution", "code", "repository"),
        )
        self._runtime = CanonicalRuntimeAdapter(
            runtime=runtime,
            runtime_registry=RuntimeRegistry([runtime]),
            execute=execute,
            validate=validate,
            critic=critic,
        )

    def invoke(self, request: CopilotInvocation):
        return self._runtime.invoke(
            task_id=request.task_id,
            task=request.prompt,
            evidence=request.evidence,
            specification=request.specification,
            constraints=request.constraints,
            unresolved_questions=request.unresolved_questions,
            required_skills=request.required_skills,
            legal_lookup=request.legal_lookup,
        )
