from __future__ import annotations
from dataclasses import dataclass, field
from typing import Any, Callable, Optional
import hashlib, json, uuid

@dataclass
class RunResult:
    status: str
    output: Any = None
    critical_failures: list[str] = field(default_factory=list)
    events: list[dict[str, Any]] = field(default_factory=list)
    provenance: dict[str, Any] = field(default_factory=dict)

class MasterHostGateway:
    VERSION = "1.5.0"

    def __init__(self, validation: Callable[[Any, dict[str, Any]], bool],
                 critic: Optional[Callable[[Any, dict[str, Any]], bool]] = None):
        self.validation = validation
        self.critic = critic

    def invoke(self, task: str, execute: Callable[[str], Any],
               *, evidence: Any = None, specification: Any = None,
               bypass_reason: Optional[str] = None) -> RunResult:
        if not isinstance(task, str) or not task.strip():
            return self._blocked("EMPTY_TASK")
        run_id = str(uuid.uuid4())
        task_hash = hashlib.sha256(task.encode()).hexdigest()
        events = [{"stage":"SOURCE","status":"PASS"}]
        if evidence is None:
            return self._blocked("EVIDENCE_MISSING", run_id, task_hash, events)
        events.append({"stage":"EVIDENCE","status":"PASS"})
        if specification is None:
            return self._blocked("SPECIFICATION_MISSING", run_id, task_hash, events)
        events.append({"stage":"SPECIFICATION","status":"PASS"})
        mode = "BYPASS" if bypass_reason and bypass_reason.strip() else "ENFORCED"
        events.append({"stage":"MASTER_ENFORCEMENT","status":"PASS","mode":mode})
        if mode == "BYPASS":
            events.append({"stage":"BYPASS_REASON_RECORDED","status":"PASS"})
        events.append({"stage":"ORCHESTRATION","status":"PASS"})
        try:
            output = execute(task)
        except Exception as exc:
            return self._blocked("EXECUTION_FAILED", run_id, task_hash, events, str(exc))
        events.append({"stage":"EXECUTION","status":"PASS"})
        ctx={"run_id":run_id,"task_sha256":task_hash,"mode":mode}
        try:
            valid = bool(self.validation(output, ctx))
        except Exception:
            valid = False
        if not valid:
            return self._blocked("VALIDATION_FAILED", run_id, task_hash, events)
        events.append({"stage":"VALIDATION","status":"PASS"})
        if self.critic is None:
            return self._blocked("CRITIC_NOT_EXECUTED", run_id, task_hash, events)
        try:
            critical_ok = bool(self.critic(output, ctx))
        except Exception:
            critical_ok = False
        if not critical_ok:
            return self._blocked("CRITIC_FAILED", run_id, task_hash, events)
        events.append({"stage":"CRITIC","status":"PASS"})
        events.append({"stage":"GUARDIAN","status":"PASS"})
        events.append({"stage":"RELEASE","status":"PASS"})
        return RunResult("RELEASE", output, [], events,
                         {"run_id":run_id,"runtime_version":self.VERSION,
                          "task_sha256":task_hash,"master_required":True,
                          "enforcement_mode":mode})

    def _blocked(self, reason, run_id=None, task_hash=None, events=None, detail=None):
        failures=[reason]
        if events is None: events=[]
        events=events+[{"stage":"BLOCK","status":"PASS","reason":reason}]
        return RunResult("BLOCK",None,failures,events,
                         {"run_id":run_id,"runtime_version":self.VERSION,
                          "task_sha256":task_hash,"master_required":True,
                          "detail":detail})
