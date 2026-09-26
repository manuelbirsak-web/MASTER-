"""Governed MASTER Agent Registry and specialist routing."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable, Mapping


class AgentRegistryBlocked(RuntimeError):
    """Raised when an agent route cannot be governed safely."""


@dataclass(frozen=True)
class AgentDescriptor:
    agent_id: str
    version: str
    status: str
    capabilities: tuple[str, ...]
    required_skills: tuple[str, ...] = ()
    required_tools: tuple[str, ...] = ()
    independent_critic_required: bool = True
    guardian_required: bool = True


class AgentRegistry:
    """MASTER-controlled registry; runtime/provider heuristics have no authority."""

    def __init__(self, agents: Iterable[AgentDescriptor] = ()) -> None:
        self._agents: dict[str, AgentDescriptor] = {}
        for agent in agents:
            self.register(agent)

    def register(self, agent: AgentDescriptor) -> None:
        if not agent.agent_id.strip() or not agent.version.strip():
            raise AgentRegistryBlocked("Agent identity and version are mandatory.")
        if not agent.capabilities:
            raise AgentRegistryBlocked(f"Agent has no capabilities: {agent.agent_id}")
        if agent.agent_id in self._agents:
            raise AgentRegistryBlocked(f"Duplicate agent_id: {agent.agent_id}")
        if agent.status != "RELEASED":
            raise AgentRegistryBlocked(
                f"Only RELEASED agents may enter the executable registry: {agent.agent_id}"
            )
        if not agent.guardian_required:
            raise AgentRegistryBlocked(f"Guardian cannot be disabled for agent: {agent.agent_id}")
        self._agents[agent.agent_id] = agent

    def resolve(self, agent_ids: Iterable[str]) -> tuple[AgentDescriptor, ...]:
        requested = tuple(agent_ids)
        if not requested:
            raise AgentRegistryBlocked("At least one released Agent must be selected.")
        missing = tuple(x for x in requested if x not in self._agents)
        if missing:
            raise AgentRegistryBlocked(f"Requested agents are unavailable: {missing}")
        return tuple(self._agents[x] for x in requested)

    def route_by_capability(self, capability: str) -> tuple[AgentDescriptor, ...]:
        if not capability.strip():
            raise AgentRegistryBlocked("Capability is required for specialist routing.")
        matches = tuple(
            a for a in self._agents.values() if capability in a.capabilities
        )
        if not matches:
            raise AgentRegistryBlocked(
                f"No released specialist provides capability: {capability}"
            )
        return matches

    def snapshot(self) -> Mapping[str, AgentDescriptor]:
        return dict(self._agents)
