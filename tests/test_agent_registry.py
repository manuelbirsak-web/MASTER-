import pytest

from master_core.agent_registry import (
    AgentDescriptor, AgentRegistry, AgentRegistryBlocked,
)


def _agent(agent_id="MASTER-SPECIALIST-GENERAL"):
    return AgentDescriptor(
        agent_id, "1.0.0", "RELEASED", ("general.execution",),
        required_skills=("MASTER-CORE-EXECUTION",),
    )


def test_registry_resolves_released_agent():
    registry = AgentRegistry([_agent()])
    assert registry.resolve(("MASTER-SPECIALIST-GENERAL",))[0].agent_id == "MASTER-SPECIALIST-GENERAL"


def test_registry_blocks_unreleased_agent():
    with pytest.raises(AgentRegistryBlocked):
        AgentRegistry([AgentDescriptor("X", "1.0.0", "DRAFT", ("x",))])


def test_registry_blocks_duplicate_agent():
    with pytest.raises(AgentRegistryBlocked):
        AgentRegistry([_agent(), _agent()])


def test_registry_routes_by_capability():
    registry = AgentRegistry([_agent()])
    assert registry.route_by_capability("general.execution")[0].agent_id == "MASTER-SPECIALIST-GENERAL"


def test_registry_blocks_unknown_capability():
    with pytest.raises(AgentRegistryBlocked):
        AgentRegistry([_agent()]).route_by_capability("unknown")


def test_registry_cannot_disable_guardian():
    with pytest.raises(AgentRegistryBlocked):
        AgentRegistry([AgentDescriptor("X", "1.0.0", "RELEASED", ("x",), guardian_required=False)])
