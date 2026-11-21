"""Provider-neutral host boundary for MASTER vNext.

A host must submit incoming work through this adapter. The adapter refuses to
surface a business result unless the vNext control plane reaches RELEASE.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Callable, Mapping, Sequence

from .vnext_runtime import (
    CriticRecord, EvidenceRecord, MasterOrchestrator, Specification, Status, Task, ValidationRecord,
)
from .source_truth import SourceRecord, ClaimRecord, ExecutionEvent
)


@dataclass(frozen=True)
class HostInvocation:
    task_id: str
    task: str
    evidence: Sequence[Any]
    specification: Mapping[str, Any]
    constraints: Sequence[str] = ()
    unresolved_questions: Sequence[str] = ()
    required_skills: Sequence[str] = ()
    required_agents: Sequence[str] = ()
    required_capabilities: Sequence[str] = ()
    required_tools: Sequence[str] = ()
    required_tool_capabilities: Sequence[str] = ()
    provider_id: str | None = None
    multimodal_required: bool = False
    source_records: Sequence[SourceRecord] = ()
    source_bytes: Mapping[str, bytes] = field(default_factory=dict)
    claims: Sequence[ClaimRecord] = ()
    execution_events: Sequence[ExecutionEvent] = ()


class MasterHostAdapter:
    VERSION = "0.4.0"

    def __init__(
        self,
        *,
        execute: Callable[[Any], Any],
        validate: Callable[[Any], Sequence[ValidationRecord]],
        critic: Callable[[Any], CriticRecord],
    ) -> None:
        self._runtime = MasterOrchestrator(
            executor=execute,
            validator=validate,
            critic=critic,
        )

    def invoke(self, request: HostInvocation):
        if not request.task.strip():
            raise ValueError("MASTER_BLOCKED: EMPTY_TASK")
        if not request.specification:
            raise ValueError("MASTER_BLOCKED: SPECIFICATION_MISSING")
        if request.evidence is None:
            raise ValueError("MASTER_BLOCKED: EVIDENCE_MISSING")

        spec = Specification(
            specification_id=str(request.specification.get("id", "")),
            version=str(request.specification.get("version", "")),
            requirements=tuple(str(x) for x in request.specification.get("requirements", ())),
            acceptance_criteria=tuple(str(x) for x in request.specification.get("acceptance_criteria", ())),
            locked=bool(request.specification.get("locked", False)),
        )
        evidence = tuple(
            EvidenceRecord(str(item), f"SRC-{item}", "VERIFIED", item)
            for item in request.evidence
        )
        task = Task(
            task_id=request.task_id,
            objective=request.task,
            constraints=tuple(request.constraints),
            required_evidence=tuple(str(x) for x in request.evidence),
            evidence=evidence,
            unresolved_questions=tuple(request.unresolved_questions),
            specification=spec,
            required_skills=tuple(request.required_skills) or ("MASTER-CORE-EXECUTION",),
            required_agents=tuple(request.required_agents),
            required_capabilities=tuple(request.required_capabilities) or ("general.execution",),
            required_tools=tuple(request.required_tools),
            required_tool_capabilities=tuple(request.required_tool_capabilities),
            provider_id=request.provider_id,
            multimodal_required=request.multimodal_required,
            source_records=tuple(request.source_records),
            source_bytes=dict(request.source_bytes or {}),
            claims=tuple(request.claims),
            execution_events=tuple(request.execution_events),
        )
        state = self._runtime.run(task)
        if state.status is not Status.RELEASED:
            # Fail closed: no governed business result is surfaced.
            state.artifact = None
        return state
