"""Provider-neutral host boundary for MASTER vNext.

A host must submit incoming work through this adapter. The adapter refuses to
surface a business result unless the vNext control plane reaches RELEASE.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable, Mapping, Sequence

from .vnext_runtime import (
    CriticRecord, MasterOrchestrator, Status, Task, ValidationRecord,
)


@dataclass(frozen=True)
class HostInvocation:
    task_id: str
    task: str
    evidence: Sequence[Any]
    specification: Mapping[str, Any]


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

        task = Task(
            task_id=request.task_id,
            objective=request.task,
            required_evidence=tuple(str(x) for x in request.evidence),
        )
        state = self._runtime.run(task)
        if state.status is not Status.RELEASED:
            # Fail closed: no governed business result is surfaced.
            state.artifact = None
        return state
