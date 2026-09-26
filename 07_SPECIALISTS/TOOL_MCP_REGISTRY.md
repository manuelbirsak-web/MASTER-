# MASTER Tool / MCP Registry vNext

The executable Tool Registry is controlled by MASTER Core / ORCHESTRATOR.

Rules:
- tools are portable governed capability descriptors;
- only RELEASED tools may execute;
- tool identity/version and capabilities are mandatory;
- tool kind is constrained to MASTER-supported capability classes;
- deterministic capability routing is allowed only through the governed registry;
- unavailable or unreleased tools fail closed;
- destructive tools require an explicit approval policy;
- runtime/provider discovery cannot override registry governance.

Implementation: `master_core/tool_registry.py`
