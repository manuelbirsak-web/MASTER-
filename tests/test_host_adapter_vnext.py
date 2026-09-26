import pytest

from master_core import CriticRecord, MasterHostAdapter, Status, ValidationRecord
from master_core.host_adapter import HostInvocation


def _adapter():
    return MasterHostAdapter(
        execute=lambda state: {"ok": True},
        validate=lambda state: [
            ValidationRecord("result exists", "PASS", "artifact", "artifact")
        ],
        critic=lambda state: CriticRecord("PASS"),
    )


def test_host_adapter_releases_only_through_master():
    state = _adapter().invoke(
        HostInvocation("H-001", "execute governed work", ("source-1",), {"accept": True})
    )
    assert state.status is Status.RELEASED
    assert state.artifact == {"ok": True}


def test_host_adapter_blocks_missing_specification():
    with pytest.raises(ValueError, match="SPECIFICATION_MISSING"):
        _adapter().invoke(
            HostInvocation("H-002", "execute governed work", ("source-1",), {})
        )


def test_host_adapter_does_not_surface_blocked_output():
    adapter = MasterHostAdapter(
        execute=lambda state: {"sensitive": "unreleased"},
        validate=lambda state: [
            ValidationRecord("result", "FAIL", "pass", "fail")
        ],
        critic=lambda state: CriticRecord("PASS"),
    )
    state = adapter.invoke(
        HostInvocation("H-003", "must block", ("source-1",), {"accept": True})
    )
    assert state.status is Status.BLOCKED
    assert state.artifact is None
