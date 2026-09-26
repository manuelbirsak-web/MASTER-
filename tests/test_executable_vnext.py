from master_core import MasterOrchestrator, Status, Task, ValidationRecord, CriticRecord


def _runtime(validator=None, critic=None):
    def executor(state):
        return {"result": "ok", "task_id": state.task.task_id}

    def default_validator(state):
        return [ValidationRecord(
            requirement="artifact exists",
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
    state = _runtime().run(Task("T-001", "produce controlled result"))
    assert state.status is Status.RELEASED
    assert state.guardian is not None
    assert state.guardian.status == "RELEASE"
    assert state.provenance
    assert [e["stage"] for e in state.events][-3:] == [
        "PROVENANCE", "OBSERVABILITY", "CONTROLLED_LEARNING"
    ]


def test_validation_failure_is_fail_closed():
    def bad_validator(state):
        return [ValidationRecord("x", "FAIL", "pass", "fail")]
    state = _runtime(validator=bad_validator).run(Task("T-002", "must block"))
    assert state.status is Status.BLOCKED
    assert not state.provenance


def test_critic_failure_is_fail_closed():
    def bad_critic(state):
        return CriticRecord("FAIL", ("unsupported assumption",))
    state = _runtime(critic=bad_critic).run(Task("T-003", "must block"))
    assert state.status is Status.BLOCKED
    assert state.guardian is None


def test_empty_artifact_is_fail_closed():
    def executor(state):
        return None
    runtime = MasterOrchestrator(
        executor=executor,
        validator=lambda s: [],
        critic=lambda s: CriticRecord("PASS"),
    )
    state = runtime.run(Task("T-004", "must block"))
    assert state.status is Status.BLOCKED
