import pytest

from master_core.tool_registry import ToolDescriptor, ToolRegistry, ToolRegistryBlocked


def _tool(tool_id="MASTER-TOOL-GENERAL"):
    return ToolDescriptor(
        tool_id, "1.0.0", "RELEASED", "MCP", ("general.execution",),
        endpoint="mcp://general"
    )


def test_registry_resolves_released_tool():
    registry = ToolRegistry([_tool()])
    assert registry.resolve(("MASTER-TOOL-GENERAL",))[0].tool_id == "MASTER-TOOL-GENERAL"


def test_registry_blocks_unreleased_tool():
    with pytest.raises(ToolRegistryBlocked):
        ToolRegistry([ToolDescriptor("X", "1.0.0", "DRAFT", "MCP", ("x",))])


def test_registry_blocks_duplicate_tool():
    with pytest.raises(ToolRegistryBlocked):
        ToolRegistry([_tool(), _tool()])


def test_registry_routes_by_capability():
    registry = ToolRegistry([_tool()])
    assert registry.route_by_capability("general.execution")[0].tool_id == "MASTER-TOOL-GENERAL"


def test_registry_blocks_unknown_capability():
    with pytest.raises(ToolRegistryBlocked):
        ToolRegistry([_tool()]).route_by_capability("unknown")


def test_destructive_tool_requires_approval():
    with pytest.raises(ToolRegistryBlocked):
        ToolRegistry([ToolDescriptor(
            "DELETE", "1.0.0", "RELEASED", "API", ("delete",),
            destructive=True, requires_approval=False
        )])
