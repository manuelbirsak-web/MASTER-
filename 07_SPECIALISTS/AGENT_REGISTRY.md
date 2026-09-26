# MASTER Agent Registry vNext

The executable Agent Registry is controlled by MASTER Core / ORCHESTRATOR.

Rules:
- Agents are portable governed artifacts;
- only RELEASED Agents may execute;
- duplicate identities are blocked;
- an Agent must declare capabilities;
- Guardian cannot be disabled;
- specialist routing is capability-based and deterministic;
- runtime/provider suggestions are advisory and cannot override registry governance.

Implementation: `master_core/agent_registry.py`
