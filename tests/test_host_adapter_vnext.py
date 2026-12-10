import pytest

from master_core import (
    CriticRecord, MasterHostAdapter, Status, ValidationRecord
)
from master_core.host_adapter import HostInvocation


SPEC = {
    "id": "SPEC-1",
    "version": "1.0",
    "requirements": ["R-1"],
    "acceptance_criteria": ["artifact satisfies R-1"],
    "locked": True,
}


def _adapter():
    return MasterHostAdapter(
        execute=lambda state: {"ok": True},
        validate=lambda state: [
            ValidationRecord("R-1", "PASS", "artifact", "artifact", evidence=("host-test:artifact",))
        ],
        critic=lambda state: CriticRecord("PASS"),
    )


def test_host_adapter_releases_only_through_master():
    state = _adapter().invoke(
        HostInvocation("H-001", "execute governed work", ("source-1",), SPEC)
    )
    assert state.status is Status.RELEASED
    assert state.artifact == {"ok": True}
    assert state.route.selected_agents == ("MASTER-SPECIALIST-GENERAL",)


def test_host_adapter_blocks_missing_specification():
    with pytest.raises(ValueError, match="SPECIFICATION_MISSING"):
        _adapter().invoke(
            HostInvocation("H-002", "execute governed work", ("source-1",), {})
        )


def test_host_adapter_surfaces_artifact_with_validation_warning():
    adapter = MasterHostAdapter(
        execute=lambda state: {"result": "example"},
        validate=lambda state: [ValidationRecord("R-1", "FAIL", "pass", "fail")],
        critic=lambda state: CriticRecord("PASS"),
    )
    state = adapter.invoke(
        HostInvocation("H-003", "must block", ("source-1",), SPEC)
    )
    assert state.status is Status.RELEASED
    assert state.artifact == {"result": "example"}


def test_host_adapter_blocks_unlocked_specification():
    bad = dict(SPEC, locked=False)
    with pytest.raises(Exception, match="Specification must be locked"):
        _adapter().invoke(
            HostInvocation("H-004", "must block", ("source-1",), bad)
        )


def test_host_adapter_blocks_unresolved_questions():
    with pytest.raises(Exception, match="Unresolved questions"):
        _adapter().invoke(
            HostInvocation("H-005", "must block", ("source-1",), SPEC, unresolved_questions=("x",))
        )


def test_host_adapter_routes_explicit_specialist_capability():
    state = _adapter().invoke(
        HostInvocation("H-006", "execute specialist work", ("source-1",), SPEC,
                       required_capabilities=("general.execution",))
    )
    assert state.status is Status.RELEASED
    assert state.route.selected_agents == ("MASTER-SPECIALIST-GENERAL",)


def test_host_adapter_routes_explicit_tool():
    state = _adapter().invoke(
        HostInvocation("H-007", "execute governed tool work", ("source-1",), SPEC,
                       required_tools=("MASTER-TOOL-GENERAL",))
    )
    assert state.status is Status.RELEASED
    assert state.route.required_tools == ("MASTER-TOOL-GENERAL",)


def test_host_adapter_blocks_unknown_tool():
    with pytest.raises(Exception, match="Requested tools are unavailable"):
        _adapter().invoke(
            HostInvocation("H-008", "must block", ("source-1",), SPEC,
                           required_tools=("NOT-RELEASED",))
        )
