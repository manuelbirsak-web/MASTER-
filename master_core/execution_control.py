"""Executable execution-continuity and artifact-integrity controls."""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from pathlib import Path
import hashlib
import json


class ControlBlocked(RuntimeError):
    pass


class WorkstreamState(str, Enum):
    PENDING = "PENDING"
    READY = "READY"
    RUNNING = "RUNNING"
    VALIDATING = "VALIDATING"
    RELEASED = "RELEASED"
    BLOCKED = "BLOCKED"


_ALLOWED = {
    WorkstreamState.PENDING: {WorkstreamState.READY, WorkstreamState.BLOCKED},
    WorkstreamState.READY: {WorkstreamState.RUNNING, WorkstreamState.BLOCKED},
    WorkstreamState.RUNNING: {WorkstreamState.VALIDATING, WorkstreamState.BLOCKED},
    WorkstreamState.VALIDATING: {WorkstreamState.RELEASED, WorkstreamState.BLOCKED},
    WorkstreamState.RELEASED: set(),
    WorkstreamState.BLOCKED: set(),
}


@dataclass
class Workstream:
    workstream_id: str
    objective: str
    dependencies: tuple[str, ...] = ()
    state: WorkstreamState = WorkstreamState.PENDING
    output_ref: str | None = None
    evidence_refs: list[str] = field(default_factory=list)


@dataclass
class ExecutionLedger:
    run_id: str
    requirement_status: dict[str, str] = field(default_factory=dict)
    workstreams: dict[str, Workstream] = field(default_factory=dict)
    checkpoints: list[dict[str, object]] = field(default_factory=list)
    failures: list[dict[str, str]] = field(default_factory=list)
    retry_counts: dict[str, int] = field(default_factory=dict)

    def register_requirement(self, requirement_id: str) -> None:
        if not requirement_id.strip():
            raise ControlBlocked("Requirement ID cannot be empty.")
        self.requirement_status.setdefault(requirement_id, "PENDING")

    def set_requirement(self, requirement_id: str, status: str, evidence_ref: str) -> None:
        if requirement_id not in self.requirement_status:
            raise ControlBlocked(f"Unknown requirement: {requirement_id}")
        if status not in {"PASS", "FAIL", "NOT_TESTABLE", "NOT_APPLICABLE"}:
            raise ControlBlocked(f"Invalid requirement status: {status}")
        if status == "PASS" and not evidence_ref.strip():
            raise ControlBlocked("PASS requires an evidence reference.")
        self.requirement_status[requirement_id] = status

    def add_workstream(self, workstream: Workstream) -> None:
        if not workstream.workstream_id.strip() or not workstream.objective.strip():
            raise ControlBlocked("Workstream ID and objective are required.")
        if workstream.workstream_id in self.workstreams:
            raise ControlBlocked(f"Duplicate workstream: {workstream.workstream_id}")
        self.workstreams[workstream.workstream_id] = workstream

    def transition(self, workstream_id: str, new_state: WorkstreamState, *,
                   output_ref: str | None = None, evidence_ref: str | None = None) -> None:
        if workstream_id not in self.workstreams:
            raise ControlBlocked(f"Unknown workstream: {workstream_id}")
        item = self.workstreams[workstream_id]
        if new_state not in _ALLOWED[item.state]:
            raise ControlBlocked(f"Invalid transition: {item.state} -> {new_state}")
        unresolved = [d for d in item.dependencies
                      if d not in self.workstreams or self.workstreams[d].state != WorkstreamState.RELEASED]
        if new_state == WorkstreamState.READY and unresolved:
            raise ControlBlocked(f"Workstream dependencies are not released: {unresolved}")
        if new_state == WorkstreamState.RELEASED and (not output_ref or not evidence_ref):
            raise ControlBlocked("Workstream release requires output and evidence references.")
        item.state = new_state
        item.output_ref = output_ref or item.output_ref
        if evidence_ref:
            item.evidence_refs.append(evidence_ref)

    def checkpoint(self, stage: str, next_action: str, authoritative_ref: str) -> None:
        if not stage.strip() or not next_action.strip() or not authoritative_ref.strip():
            raise ControlBlocked("Checkpoint requires stage, next action and authoritative reference.")
        self.checkpoints.append({
            "sequence": len(self.checkpoints) + 1,
            "stage": stage,
            "next_action": next_action,
            "authoritative_ref": authoritative_ref,
        })

    def record_failure(self, category: str, error: str, recovery_action: str) -> None:
        self.failures.append({"category": category, "error": error, "recovery_action": recovery_action})

    def record_retry(self, operation_id: str, *, max_attempts: int = 3) -> int:
        if max_attempts < 1:
            raise ControlBlocked("max_attempts must be positive.")
        count = self.retry_counts.get(operation_id, 0) + 1
        if count > max_attempts:
            raise ControlBlocked(f"Retry limit reached for {operation_id}: {max_attempts}")
        self.retry_counts[operation_id] = count
        return count

    def snapshot(self) -> str:
        payload = {
            "run_id": self.run_id,
            "requirement_status": self.requirement_status,
            "workstreams": [{
                "workstream_id": w.workstream_id, "objective": w.objective,
                "dependencies": list(w.dependencies), "state": w.state.value,
                "output_ref": w.output_ref, "evidence_refs": w.evidence_refs,
            } for w in self.workstreams.values()],
            "checkpoints": self.checkpoints, "failures": self.failures,
            "retry_counts": self.retry_counts,
        }
        return json.dumps(payload, sort_keys=True)

    @classmethod
    def restore(cls, serialized: str) -> "ExecutionLedger":
        try:
            data = json.loads(serialized)
            ledger = cls(run_id=data["run_id"])
            ledger.requirement_status = dict(data["requirement_status"])
            ledger.workstreams = {
                item["workstream_id"]: Workstream(
                    item["workstream_id"], item["objective"],
                    tuple(item["dependencies"]), WorkstreamState(item["state"]),
                    item.get("output_ref"), list(item.get("evidence_refs", [])),
                ) for item in data["workstreams"]
            }
            ledger.checkpoints = list(data["checkpoints"])
            ledger.failures = list(data["failures"])
            ledger.retry_counts = dict(data.get("retry_counts", {}))
            return ledger
        except (KeyError, TypeError, ValueError, json.JSONDecodeError) as exc:
            raise ControlBlocked(f"Invalid execution checkpoint: {exc}") from exc

    def assert_releasable(self, *, require_passing_reviews: bool = True) -> None:
        incomplete = {k: v for k, v in self.requirement_status.items() if v not in {"PASS", "NOT_APPLICABLE"}}
        blocked = [k for k, v in self.workstreams.items() if v.state != WorkstreamState.RELEASED]
        if (require_passing_reviews and incomplete) or blocked:
            raise ControlBlocked(f"Release blocked; requirements={incomplete}; workstreams={blocked}")


def verify_artifact(path: str | Path, *, expected_sha256: str | None = None,
                    expected_size: int | None = None, expected_signature: bytes | None = None) -> dict[str, object]:
    """Verify actual bytes; path/name alone never establish artifact identity."""
    target = Path(path)
    if not target.is_file():
        raise ControlBlocked(f"Artifact does not exist: {target}")
    data = target.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    if expected_sha256 and digest.lower() != expected_sha256.lower():
        raise ControlBlocked("Artifact SHA-256 does not match the expected source.")
    if expected_size is not None and len(data) != expected_size:
        raise ControlBlocked("Artifact byte size does not match the expected source.")
    if expected_signature and not data.startswith(expected_signature):
        raise ControlBlocked("Artifact content signature does not match the expected format.")
    return {"path": str(target), "size": len(data), "sha256": digest}
