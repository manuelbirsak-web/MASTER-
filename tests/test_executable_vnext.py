from master_core import (
    MasterOrchestrator, Status, Task, ValidationRecord, CriticRecord,
    EvidenceRecord, Specification, LearningProposal,
)


def _task(task_id="T-001", objective="produce controlled result", **kw):
    params = dict(
        required_evidence=("E-1",),
        evidence=(EvidenceRecord("E-1", "S-1", "VERIFIED", "source"),),
        specification=Specification(
            "SPEC-1", "1.0", ("R-1",), ("artifact satisfies R-1",)
        ),
    )
    params.update(kw)
    return Task(task_id, objective, **params)


def _runtime(validator=None, critic=None):
    def executor(state):
        return {"result": "ok", "task_id": state.task.task_id}

    def default_validator(state):
        return [ValidationRecord(
            requirement="R-1",
            status="PASS",
            expected="artifact",
            actual="artifact",
            evidence=("build-output",),
        )]

    def default_critic(state):
        return CriticRecord("PASS")

    return MasterOrchestrator(
        executor=executor,
        validator=validator or default_validator,
        critic=critic or default_critic,
    )


def test_vnext_happy_path_releases():
    state = _runtime().run(_task())
    assert state.status is Status.RELEASED
    assert state.guardian is not None
    assert state.guardian.status == "RELEASE"
    assert state.provenance
    assert state.provenance[0]["schema"] == "MASTER-PROVENANCE-vNext-0.5"


def test_validation_failure_is_advisory():
    state = _runtime(
        validator=lambda s: [ValidationRecord("R-1", "FAIL", "pass", "fail")]
    ).run(_task("T-002", "must block"))
    assert state.status is Status.RELEASED
    assert state.provenance
    assert any(e["stage"] == "VALIDATION" and e["status"] == "WARNING" for e in state.events)


def test_critic_failure_is_advisory():
    state = _runtime(
        critic=lambda s: CriticRecord("FAIL", ("unsupported assumption",))
    ).run(_task("T-003", "must block"))
    assert state.status is Status.RELEASED
    assert state.guardian is not None
    assert any(e["stage"] == "CRITIC" and e["status"] == "WARNING" for e in state.events)


def test_empty_artifact_is_fail_closed():
    runtime = MasterOrchestrator(
        executor=lambda s: None,
        validator=lambda s: [],
        critic=lambda s: CriticRecord("PASS"),
    )
    state = runtime.run(_task("T-004", "must block"))
    assert state.status is Status.BLOCKED


def test_missing_evidence_blocks_before_execution():
    bad = _task("T-005", "must block", evidence=())
    try:
        _runtime().run(bad)
        assert False, "route construction must block"
    except Exception as exc:
        assert "Required evidence missing" in str(exc)


def test_unresolved_questions_block():
    bad = _task("T-006", "must block", unresolved_questions=("which format?",))
    try:
        _runtime().run(bad)
        assert False, "unresolved resolution must block"
    except Exception as exc:
        assert "Unresolved questions" in str(exc)


def test_missing_specification_blocks():
    bad = _task("T-007", "must block", specification=None)
    try:
        _runtime().run(bad)
        assert False, "missing specification must block"
    except Exception as exc:
        assert "Specification is required" in str(exc)


def test_unknown_specialist_capability_blocks():
    bad = _task("T-008", "must block", required_capabilities=("unknown.capability",))
    try:
        _runtime().run(bad)
        assert False, "unknown specialist capability must block"
    except Exception as exc:
        assert "No released specialist provides capability" in str(exc)


def test_critic_cannot_be_same_as_selected_agent():
    state = _runtime(critic=lambda s: CriticRecord(
        "PASS", reviewer="MASTER-SPECIALIST-GENERAL", independence_basis="separate-role"
    )).run(_task("T-009", "must block"))
    assert state.status is Status.RELEASED
    assert state.provenance
    assert any(e["stage"] == "CRITIC" and e["status"] == "WARNING" for e in state.events)


def test_critic_requires_independence_basis():
    state = _runtime(critic=lambda s: CriticRecord(
        "PASS", reviewer="MASTER.CRITIC", independence_basis=""
    )).run(_task("T-010", "must block"))
    assert state.status is Status.RELEASED
    assert state.provenance
    assert any(e["stage"] == "CRITIC" and e["status"] == "WARNING" for e in state.events)


def test_controlled_learning_proposal_requires_change_control():
    proposal = LearningProposal(
        proposal_id="LP-RUN-001",
        source_run_digest="run-digest",
        target="SKILL",
        change_type="IMPROVEMENT_CANDIDATE",
        rationale="recurring observation",
        evidence_refs=("validation:PASS",),
        acceptance_criteria=("full change control",),
    )
    result = MasterOrchestrator.validate_learning_proposal(proposal)
    assert result["status"] == "READY_FOR_CHANGE_CONTROL"
    assert result["mutation_executed"] is False


def test_passing_validation_without_concrete_evidence_is_reported():
    state = _runtime(
        validator=lambda s: [ValidationRecord(
            requirement="R-1", status="PASS", expected="artifact", actual="artifact", evidence=()
        )]
    ).run(_task("T-011", "evidence must be explicit"))
    assert state.status is Status.RELEASED
    assert state.provenance
    assert any(e["stage"] == "VALIDATION" and e["status"] == "WARNING" for e in state.events)


def test_missing_requirement_validation_record_is_reported():
    task = _task(
        "T-012", "all requirements must be validated",
        specification=Specification("SPEC-2", "1.0", ("R-1", "R-2"), ("both pass",))
    )
    state = _runtime().run(task)
    assert state.status is Status.RELEASED
    assert state.provenance
    assert any(e["stage"] == "VALIDATION" and e["status"] == "WARNING" for e in state.events)



def test_unavailable_reviews_are_reported_on_release():
    def unavailable(state):
        raise RuntimeError("review offline")

    runtime = _runtime(validator=unavailable, critic=unavailable)
    runtime._guardian = unavailable
    state = runtime.run(_task())
    assert state.status is Status.RELEASED
    warnings = [e["stage"] for e in state.events if e["status"] == "WARNING"]
    assert warnings == ["VALIDATION", "CRITIC", "GUARDIAN"]
    assert state.ledger.requirement_status["R-1"] == "PENDING"
    assert state.provenance[-1]["record"]["critic"] is None
