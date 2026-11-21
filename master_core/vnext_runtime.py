"""Executable MASTER vNext control-plane runtime.

The runtime implements governance, routing and release gates. Domain execution is
provider-independent and supplied through explicit callables; the runtime never
silently substitutes a provider or bypasses a mandatory gate.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Any, Callable, Mapping, Sequence
import hashlib
import json

from .skill_registry import SkillDescriptor, SkillRegistry
from .agent_registry import AgentDescriptor, AgentRegistry
from .tool_registry import ToolDescriptor, ToolRegistry
from .critic_contract import IndependentCriticContract, CriticContractBlocked
from .guardian_contract import GuardianReleaseContract, GuardianContractBlocked
from .observability import ObservabilityContract, ObservabilityContractBlocked
from .controlled_learning import ControlledLearningContract, LearningProposal
from .execution_control import ExecutionLedger, Workstream, WorkstreamState, ControlBlocked
from .source_truth import SourceRecord, ClaimRecord, ExecutionEvent, validate_claim, verify_bytes


PIPELINE: tuple[str, ...] = (
    "DISCOVER", "SOURCE", "SOURCE_TRUTH", "EVIDENCE", "RESOLUTION", "SPECIFICATION",
    "SKILL_SELECTION", "ORCHESTRATION", "EXECUTION", "BUILD",
    "VALIDATION", "CRITIC", "GUARDIAN", "RELEASE", "PROVENANCE",
    "OBSERVABILITY", "CONTROLLED_LEARNING",
)


class Status(str, Enum):
    READY = "READY"
    EXECUTING = "EXECUTING"
    VALIDATING = "VALIDATING"
    CRITIC_REVIEW = "CRITIC_REVIEW"
    GUARDIAN_REVIEW = "GUARDIAN_REVIEW"
    RELEASED = "RELEASED"
    BLOCKED = "BLOCKED"


@dataclass(frozen=True)
class EvidenceRecord:
    evidence_id: str
    source_id: str
    status: str
    value: Any = None


@dataclass(frozen=True)
class Specification:
    specification_id: str
    version: str
    requirements: tuple[str, ...]
    acceptance_criteria: tuple[str, ...]
    locked: bool = True


@dataclass(frozen=True)
class Task:
    task_id: str
    objective: str
    constraints: tuple[str, ...] = ()
    required_evidence: tuple[str, ...] = ()
    evidence: tuple[EvidenceRecord, ...] = ()
    unresolved_questions: tuple[str, ...] = ()
    specification: Specification | None = None
    required_skills: tuple[str, ...] = ("MASTER-CORE-EXECUTION",)
    required_agents: tuple[str, ...] = ()
    required_capabilities: tuple[str, ...] = ("general.execution",)
    required_tools: tuple[str, ...] = ()
    required_tool_capabilities: tuple[str, ...] = ()
    provider_id: str | None = None
    multimodal_required: bool = False
    source_records: tuple[SourceRecord, ...] = ()
    source_bytes: Mapping[str, bytes] = field(default_factory=dict)
    claims: tuple[ClaimRecord, ...] = ()
    execution_events: tuple[ExecutionEvent, ...] = ()


@dataclass(frozen=True)
class Route:
    task_id: str
    objective: str
    constraints: tuple[str, ...]
    required_evidence: tuple[str, ...]
    unresolved_questions: tuple[str, ...]
    selected_skills: tuple[str, ...]
    selected_agents: tuple[str, ...]
    required_tools: tuple[str, ...]
    execution_plan: tuple[str, ...]
    validation_plan: tuple[str, ...]
    critic_required: bool = True
    guardian_required: bool = True
    release_conditions: tuple[str, ...] = ()


@dataclass(frozen=True)
class ValidationRecord:
    requirement: str
    status: str
    expected: str
    actual: str
    evidence: tuple[str, ...] = ()
    validator: str = "MASTER.VALIDATOR"


@dataclass(frozen=True)
class CriticRecord:
    status: str
    findings: tuple[str, ...] = ()
    reviewer: str = "MASTER.CRITIC"
    independence_basis: str = "contract:distinct-review-role"


@dataclass(frozen=True)
class GuardianRecord:
    status: str
    reasons: tuple[str, ...] = ()
    reviewer: str = "MASTER.GUARDIAN"


@dataclass
class ExecutionState:
    task: Task
    route: Route
    status: Status = Status.READY
    artifact: Any = None
    validations: list[ValidationRecord] = field(default_factory=list)
    critic: CriticRecord | None = None
    guardian: GuardianRecord | None = None
    provenance: list[dict[str, Any]] = field(default_factory=list)
    events: list[dict[str, Any]] = field(default_factory=list)
    ledger: ExecutionLedger | None = None

    def event(self, stage: str, status: str, **data: Any) -> None:
        self.events.append({
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "stage": stage,
            "status": status,
            **data,
        })


class MasterBlocked(RuntimeError):
    """Raised when fail-closed governance prevents continuation."""


Executor = Callable[[ExecutionState], Any]
Validator = Callable[[ExecutionState], Sequence[ValidationRecord]]
Critic = Callable[[ExecutionState], CriticRecord]


class MasterOrchestrator:
    """Reference executable control plane for MASTER vNext 0.2+."""

    def __init__(
        self,
        *,
        executor: Executor,
        validator: Validator,
        critic: Critic,
        skills: Mapping[str, Any] | None = None,
    ) -> None:
        self.executor = executor
        self.validator = validator
        self.critic = critic
        self.skills = dict(skills or {
            "MASTER-CORE-EXECUTION": SkillDescriptor(
                "MASTER-CORE-EXECUTION", "1.0.0", "RELEASED",
                "master_core.executor"
            )
        })
        self.skill_registry = SkillRegistry(self.skills.values())
        self.agents = dict(self._default_agents())
        self.agent_registry = AgentRegistry(self.agents.values())
        self.tools = dict(self._default_tools())
        self.tool_registry = ToolRegistry(self.tools.values())

    @staticmethod
    def _default_agents() -> Mapping[str, AgentDescriptor]:
        return {
            "MASTER-SPECIALIST-GENERAL": AgentDescriptor(
                "MASTER-SPECIALIST-GENERAL", "1.0.0", "RELEASED",
                ("general.execution",), ("MASTER-CORE-EXECUTION",), (), True, True
            )
        }

    @staticmethod
    def _default_tools() -> Mapping[str, ToolDescriptor]:
        return {
            "MASTER-TOOL-GENERAL": ToolDescriptor(
                "MASTER-TOOL-GENERAL", "1.0.0", "RELEASED", "MCP",
                ("general.execution",), "mcp://general"
            )
        }

    @staticmethod
    def validate_learning_proposal(proposal: LearningProposal) -> Mapping[str, object]:
        return ControlledLearningContract().approve_for_review(proposal)

    def route(self, task: Task) -> Route:
        if not task.task_id.strip() or not task.objective.strip():
            raise MasterBlocked("Cannot construct route without task_id and objective.")
        required_evidence = task.required_evidence
        evidence_ids = {e.evidence_id for e in task.evidence}
        missing = tuple(x for x in required_evidence if x not in evidence_ids)
        if missing:
            raise MasterBlocked(f"Required evidence missing: {missing}")
        if task.unresolved_questions:
            raise MasterBlocked(f"Unresolved questions: {task.unresolved_questions}")
        if task.multimodal_required and not task.source_records:
            raise MasterBlocked("Multimodal evidence requires a source registry; refusing unbound media.")
        source_ids = [record.source_id for record in task.source_records]
        if len(source_ids) != len(set(source_ids)):
            raise MasterBlocked("Duplicate source_id in source registry.")
        source_map = {record.source_id: record for record in task.source_records}
        try:
            for record in task.source_records:
                record.assert_primary_displayable()
                payload = task.source_bytes.get(record.source_id)
                if payload is None:
                    raise ValueError(f"Actual source bytes missing: {record.source_id}")
                verify_bytes(payload, record)
            for claim in task.claims:
                validate_claim(claim, sources=source_map, events=task.execution_events)
        except Exception as exc:
            raise MasterBlocked(f"Source/claim truth gate blocked: {exc}") from exc
        if task.specification is None:
            raise MasterBlocked("Specification is required.")
        if not task.specification.locked:
            raise MasterBlocked("Specification must be locked before execution.")
        if not task.specification.requirements:
            raise MasterBlocked("Specification has no requirements.")
        if not task.specification.acceptance_criteria:
            raise MasterBlocked("Specification has no acceptance criteria.")
        selected = self.skill_registry.resolve(task.required_skills)
        if task.required_agents:
            selected_agents = self.agent_registry.resolve(task.required_agents)
        else:
            matches = []
            for capability in task.required_capabilities:
                matches.extend(self.agent_registry.route_by_capability(capability))
            unique = {a.agent_id: a for a in matches}
            selected_agents = tuple(unique.values())
        if not selected_agents:
            raise MasterBlocked("No governed specialist agent selected.")
        if task.required_tools:
            selected_tools = self.tool_registry.resolve(task.required_tools)
        elif task.required_tool_capabilities:
            matches = []
            for capability in task.required_tool_capabilities:
                matches.extend(self.tool_registry.route_by_capability(capability))
            selected_tools = tuple({t.tool_id: t for t in matches}.values())
        else:
            selected_tools = self.tool_registry.route_by_capability("general.execution")
        route = Route(
            task_id=task.task_id,
            objective=task.objective,
            constraints=task.constraints,
            required_evidence=required_evidence,
            unresolved_questions=(),
            selected_skills=tuple(s.skill_id for s in selected),
            selected_agents=tuple(a.agent_id for a in selected_agents),
            required_tools=tuple(t.tool_id for t in selected_tools),
            execution_plan=("EXECUTE_SPECIFICATION",),
            validation_plan=("VALIDATE_MANDATORY_REQUIREMENTS",),
            critic_required=True,
            guardian_required=True,
            release_conditions=(
                "validation_pass",
                "critic_pass",
                "guardian_release",
                "provenance_complete",
            ),
        )
        return route

    def run(self, task: Task) -> ExecutionState:
        route = self.route(task)
        ledger = ExecutionLedger(task.task_id)
        for requirement in task.specification.requirements:
            ledger.register_requirement(requirement)
        ledger.add_workstream(Workstream("PRIMARY", task.objective))
        ledger.transition("PRIMARY", WorkstreamState.READY)
        ledger.transition("PRIMARY", WorkstreamState.RUNNING)
        ledger.checkpoint("ORCHESTRATION", "execute primary workstream", f"task:{task.task_id}")
        state = ExecutionState(task=task, route=route, ledger=ledger)
        state.event("DISCOVER", "PASS", task_id=task.task_id, provider=task.provider_id or "unspecified")
        state.event("SOURCE", "PASS", count=len(task.evidence))
        if task.multimodal_required:
            state.event("SOURCE_TRUTH", "PASS", sources=len(task.source_records), claims=len(task.claims))
        state.event("EVIDENCE", "PASS", verified=sum(e.status == "VERIFIED" for e in task.evidence))
        state.event("RESOLUTION", "PASS")
        state.event("SPECIFICATION", "PASS",
                    specification_id=task.specification.specification_id,
                    version=task.specification.version)
        state.event("SKILL_SELECTION", "PASS", controlled_by="ORCHESTRATOR", skills=state.route.selected_skills)
        state.event("ORCHESTRATION", "PASS", agents=state.route.selected_agents, capabilities=task.required_capabilities, tools=state.route.required_tools)

        state.status = Status.EXECUTING
        state.event("EXECUTION", "START")
        try:
            state.artifact = self.executor(state)
        except Exception as exc:
            return self._block(state, "BUILD", f"execution/build failed: {exc}")

        if state.artifact is None:
            return self._block(state, "BUILD", "builder returned no artifact")

        state.event("BUILD", "PASS")
        state.ledger.checkpoint("BUILD", "validate produced artifact", f"task:{task.task_id}")
        state.ledger.transition("PRIMARY", WorkstreamState.VALIDATING)
        state.status = Status.VALIDATING
        state.event("VALIDATION", "START")
        try:
            state.validations = list(self.validator(state))
        except Exception as exc:
            return self._block(state, "VALIDATION", f"validation unavailable: {exc}")

        if not state.validations:
            return self._block(state, "VALIDATION", "no validation records produced")
        failures = [v for v in state.validations if v.status != "PASS"]
        if failures:
            return self._block(state, "VALIDATION", "mandatory validation did not pass")

        validated_requirements = {record.requirement for record in state.validations}
        missing_requirements = sorted(set(state.ledger.requirement_status) - validated_requirements)
        if missing_requirements:
            return self._block(
                state, "VALIDATION",
                f"requirements lack explicit validation records: {missing_requirements}",
            )
        for record in state.validations:
            if record.status == "PASS" and not record.evidence:
                return self._block(
                    state, "VALIDATION",
                    f"PASS requires concrete evidence references: {record.requirement}",
                )
            if record.requirement in state.ledger.requirement_status:
                state.ledger.set_requirement(
                    record.requirement,
                    record.status,
                    record.evidence[0] if record.evidence else "",
                )
        state.event("VALIDATION", "PASS", checks=len(state.validations))
        state.ledger.checkpoint("VALIDATION", "complete CRITIC and GUARDIAN gates", f"task:{task.task_id}")
        state.status = Status.CRITIC_REVIEW
        state.event("CRITIC", "START")
        try:
            state.critic = self.critic(state)
        except Exception as exc:
            return self._block(state, "CRITIC", f"critic unavailable: {exc}")
        try:
            IndependentCriticContract().validate(state.critic, state.route)
        except CriticContractBlocked as exc:
            return self._block(state, "CRITIC", str(exc))
        state.event("CRITIC", "PASS", reviewer=state.critic.reviewer, independence_basis=state.critic.independence_basis)

        state.status = Status.GUARDIAN_REVIEW
        state.event("GUARDIAN", "START")
        state.guardian = self._guardian(state)
        if state.guardian.status != "RELEASE":
            return self._block(state, "GUARDIAN", "release conditions not satisfied")
        state.event("GUARDIAN", "PASS")

        state.event("RELEASE", "PASS")
        self._provenance(state)
        if not state.provenance or not self._provenance_complete(state):
            return self._block(state, "PROVENANCE", "provenance incomplete before release")
        state.event("PROVENANCE", "PASS")

        try:
            ObservabilityContract().validate(state.events)
        except ObservabilityContractBlocked as exc:
            state.status = Status.BLOCKED
            state.artifact = None
            state.event("OBSERVABILITY", "BLOCKED", reason=str(exc))
            return state

        try:
            state.ledger.transition("PRIMARY", WorkstreamState.RELEASED,
                                    output_ref=f"artifact:{self._digest(state.artifact)}",
                                    evidence_ref=f"provenance:{state.provenance[-1]['digest']}")
            state.ledger.assert_releasable()
        except ControlBlocked as exc:
            return self._block(state, "RELEASE", str(exc))
        state.status = Status.RELEASED
        state.event("OBSERVABILITY", "PASS", event_count=len(state.events))
        state.event("CONTROLLED_LEARNING", "PASS", mutation=False, governance_mutation=False)
        return state

    def _guardian(self, state: ExecutionState) -> GuardianRecord:
        try:
            GuardianReleaseContract().validate(state)
        except GuardianContractBlocked as exc:
            return GuardianRecord("BLOCKED", (str(exc),))
        return GuardianRecord("RELEASE", ())

    def _provenance(self, state: ExecutionState) -> None:
        payload = {
            "task": asdict(state.task),
            "route": asdict(state.route),
            "artifact_digest": self._digest(state.artifact),
            "validation": [asdict(v) for v in state.validations],
            "critic": asdict(state.critic) if state.critic else None,
            "guardian": asdict(state.guardian) if state.guardian else None,
        }
        state.provenance.append({
            "schema": "MASTER-PROVENANCE-vNext-0.5",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "digest": self._digest(payload),
            "record": payload,
        })

    def _block(self, state: ExecutionState, stage: str, reason: str) -> ExecutionState:
        state.status = Status.BLOCKED
        if state.ledger is not None:
            state.ledger.record_failure(stage, reason, "reinspect authoritative state; repair and resume from last checkpoint")
            primary = state.ledger.workstreams.get("PRIMARY")
            if primary is not None:
                try:
                    if primary.state not in {WorkstreamState.RELEASED, WorkstreamState.BLOCKED}:
                        state.ledger.transition("PRIMARY", WorkstreamState.BLOCKED)
                except ControlBlocked:
                    pass
        state.event(stage, "BLOCKED", reason=reason)
        return state

    @staticmethod
    def _provenance_complete(state: ExecutionState) -> bool:
        if not state.provenance:
            return False
        manifest = state.provenance[-1]
        required = {"schema", "timestamp", "digest", "record"}
        if not required.issubset(manifest):
            return False
        record = manifest.get("record", {})
        return all(key in record for key in (
            "task", "route", "artifact_digest", "validation", "critic", "guardian"
        ))

    @staticmethod
    def _digest(value: Any) -> str:
        encoded = json.dumps(value, sort_keys=True, default=str).encode()
        return hashlib.sha256(encoded).hexdigest()
