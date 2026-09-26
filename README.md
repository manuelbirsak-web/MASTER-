# MASTER vNext

Version: 0.8.0
Status: BUILDING / Tool Governance implementation

MASTER is the provider-independent engineering, orchestration, validation and release-control core.

Canonical pipeline:
DISCOVER -> SOURCE -> EVIDENCE -> RESOLUTION -> SPECIFICATION -> SKILL_SELECTION -> ORCHESTRATION -> EXECUTION -> BUILD -> VALIDATION -> CRITIC -> GUARDIAN -> RELEASE -> PROVENANCE -> OBSERVABILITY -> CONTROLLED_LEARNING

vNext 0.7 adds executable Agent Governance:
- portable Agent descriptors and registry;
- only RELEASED Agents can execute;
- duplicate, unreleased and capability-less Agents are blocked;
- every executable task resolves a governed specialist Agent;
- specialist routing is capability-based and deterministic;
- ORCHESTRATOR controls Agent selection;
- host requests can explicitly declare required Agents or capabilities;
- Guardian cannot be disabled at Agent level.

Existing gates remain mandatory: evidence, resolution, locked specification, released Skill selection, validation, CRITIC and GUARDIAN.

The repository is the canonical implementation authority. External runtimes cannot override governance.


## vNext 0.8 — Tool / MCP Governance
- portable `ToolDescriptor` and governed `ToolRegistry`;
- only RELEASED tools can execute;
- deterministic capability routing;
- explicit tool selection through the host boundary;
- destructive tools require explicit approval policy;
- unavailable/unreleased tools fail closed.
