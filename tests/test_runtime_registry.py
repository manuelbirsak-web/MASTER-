import pytest

from master_core.runtime_adapter import (
    CanonicalRuntimeAdapter,
    RuntimeAdapterBlocked,
)
from master_core.runtime_registry import (
    RuntimeDescriptor,
    RuntimeRegistry,
    RuntimeRegistryBlocked,
)


def _runtime():
    return RuntimeDescriptor(
        "GENERIC-1",
        "1.0.0",
        "RELEASED",
        "provider-x",
        capabilities=("text",),
    )


def _spec():
    return {
        "id": "SPEC-RUNTIME-1",
        "version": "1.0.0",
        "requirements": ("artifact exists",),
        "acceptance_criteria": ("validation passes",),
        "locked": True,
    }


def _adapter():
    return CanonicalRuntimeAdapter(
        runtime=_runtime(),
        runtime_registry=RuntimeRegistry([_runtime()]),
        execute=lambda state: {"ok": True},
        validate=lambda state: [
            __import__("master_core").ValidationRecord(
                "artifact exists", "PASS", "artifact", "artifact", evidence=("runtime-test:artifact",)
            )
        ],
        critic=lambda state: __import__("master_core").CriticRecord("PASS"),
    )


def test_runtime_registry_resolves_released_runtime():
    assert RuntimeRegistry([_runtime()]).resolve("GENERIC-1").provider_id == "provider-x"


def test_runtime_registry_blocks_unreleased_runtime():
    with pytest.raises(RuntimeRegistryBlocked):
        RuntimeRegistry([RuntimeDescriptor("X", "1.0.0", "DRAFT", "provider-x")])


def test_runtime_registry_blocks_governance_override():
    with pytest.raises(RuntimeRegistryBlocked):
        RuntimeRegistry([RuntimeDescriptor(
            "X", "1.0.0", "RELEASED", "provider-x",
            governance_override_allowed=True,
        )])


def test_runtime_adapter_releases_through_canonical_master():
    state = _adapter().invoke(
        task_id="RT-001",
        task="execute governed work",
        evidence=("E-1",),
        specification=_spec(),
    )
    assert state.status.value == "RELEASED"
    assert state.task.provider_id == "provider-x"


def test_runtime_adapter_rejects_wrong_contract():
    descriptor = RuntimeDescriptor(
        "BAD", "1.0.0", "RELEASED", "provider-x",
        adapter_contract="OTHER-CONTRACT",
    )
    with pytest.raises(RuntimeAdapterBlocked):
        CanonicalRuntimeAdapter(
            runtime=descriptor,
            runtime_registry=RuntimeRegistry([RuntimeDescriptor(
                "BAD", "1.0.0", "RELEASED", "provider-x"
            )]),
            execute=lambda state: {"ok": True},
            validate=lambda state: [],
            critic=lambda state: __import__("master_core").CriticRecord("PASS"),
        )


def test_runtime_adapter_preserves_fail_closed_boundary():
    with pytest.raises(Exception, match="Unresolved questions"):
        _adapter().invoke(
            task_id="RT-002",
            task="blocked work",
            evidence=("E-1",),
            specification=_spec(),
            unresolved_questions=("unresolved",),
        )
