from master_core.copilot_adapter import CopilotInvocation, CopilotMasterAdapter
from master_core.vnext_runtime import CriticRecord, Status, ValidationRecord

def validate(state):
    return [ValidationRecord("artifact exists", "PASS", "artifact", "artifact", evidence=("copilot-test:artifact",))]

def critic(state):
    return CriticRecord(status="PASS")

def test_copilot_delegates_to_canonical_master_runtime():
    adapter = CopilotMasterAdapter(
        execute=lambda state: {"provider": "copilot", "ok": True},
        validate=validate, critic=critic)
    state = adapter.invoke(CopilotInvocation(
        task_id="COPILOT-001",
        prompt="Execute governed work",
        evidence=("EVIDENCE-1",),
        specification={
            "id": "SPEC-COPILOT-001", "version": "1.0.0",
            "requirements": ("artifact exists",),
            "acceptance_criteria": ("validation passes",),
            "locked": True,
        }))
    assert state.status is Status.RELEASED
    assert state.artifact == {"provider": "copilot", "ok": True}
    provider_events = [e for e in state.events if e.get("provider") == "github-copilot"]
    assert provider_events
    assert state.task.provider_id == "github-copilot"
    assert state.provenance
    assert state.provenance[0]["record"]["task"]["provider_id"] == "github-copilot"
    release_index = next(i for i, event in enumerate(state.events) if event["stage"] == "RELEASE")
    provenance_index = next(i for i, event in enumerate(state.events) if event["stage"] == "PROVENANCE")
    assert release_index < provenance_index

def test_copilot_cannot_bypass_unresolved_questions():
    adapter = CopilotMasterAdapter(
        execute=lambda state: {"ok": True}, validate=validate, critic=critic)
    try:
        adapter.invoke(CopilotInvocation(
            task_id="COPILOT-002", prompt="Blocked work",
            evidence=("EVIDENCE-1",),
            specification={
                "id": "SPEC-COPILOT-002", "version": "1.0.0",
                "requirements": ("artifact exists",),
                "acceptance_criteria": ("validation passes",),
                "locked": True,
            },
            unresolved_questions=("must be resolved",)))
    except RuntimeError as exc:
        assert "Unresolved questions" in str(exc)
    else:
        raise AssertionError("MASTER must fail closed for unresolved questions")