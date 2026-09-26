"""Governed MASTER Tool / MCP Registry."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable, Mapping


class ToolRegistryBlocked(RuntimeError):
    """Raised when a tool capability cannot be governed safely."""


@dataclass(frozen=True)
class ToolDescriptor:
    tool_id: str
    version: str
    status: str
    kind: str
    capabilities: tuple[str, ...]
    endpoint: str = ""
    destructive: bool = False
    requires_approval: bool = False


class ToolRegistry:
    """Provider-independent registry; runtime discovery has no governance authority."""

    def __init__(self, tools: Iterable[ToolDescriptor] = ()) -> None:
        self._tools: dict[str, ToolDescriptor] = {}
        for tool in tools:
            self.register(tool)

    def register(self, tool: ToolDescriptor) -> None:
        if not tool.tool_id.strip() or not tool.version.strip():
            raise ToolRegistryBlocked("Tool identity and version are mandatory.")
        if tool.kind not in {"MCP", "API", "WEB", "FILES", "EXTERNAL"}:
            raise ToolRegistryBlocked(f"Unsupported tool kind: {tool.kind}")
        if not tool.capabilities:
            raise ToolRegistryBlocked(f"Tool has no capabilities: {tool.tool_id}")
        if tool.tool_id in self._tools:
            raise ToolRegistryBlocked(f"Duplicate tool_id: {tool.tool_id}")
        if tool.status != "RELEASED":
            raise ToolRegistryBlocked(
                f"Only RELEASED tools may enter the executable registry: {tool.tool_id}"
            )
        if tool.destructive and not tool.requires_approval:
            raise ToolRegistryBlocked(
                f"Destructive tool requires explicit approval policy: {tool.tool_id}"
            )
        self._tools[tool.tool_id] = tool

    def resolve(self, tool_ids: Iterable[str]) -> tuple[ToolDescriptor, ...]:
        requested = tuple(tool_ids)
        if not requested:
            raise ToolRegistryBlocked("At least one released Tool must be selected.")
        missing = tuple(x for x in requested if x not in self._tools)
        if missing:
            raise ToolRegistryBlocked(f"Requested tools are unavailable: {missing}")
        return tuple(self._tools[x] for x in requested)

    def route_by_capability(self, capability: str) -> tuple[ToolDescriptor, ...]:
        if not capability.strip():
            raise ToolRegistryBlocked("Capability is required for tool routing.")
        matches = tuple(t for t in self._tools.values() if capability in t.capabilities)
        if not matches:
            raise ToolRegistryBlocked(
                f"No released tool provides capability: {capability}"
            )
        return matches

    def snapshot(self) -> Mapping[str, ToolDescriptor]:
        return dict(self._tools)
