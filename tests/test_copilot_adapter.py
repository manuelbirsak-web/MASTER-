from master_core.copilot_adapter import CopilotInvocation, CopilotMasterAdapter
from master_core.vnext_runtime import CriticRecord, Status, ValidationRecord

def validate(state):
    return [ValidationRecord("artifact exists", "PASS", "artifact", "artifact")]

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
    assert any(e.get("provider") == "github-copilot" for e in state.events)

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