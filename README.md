# MASTER vNext

Version: 0.6.0
Status: BUILDING / skill governance implementation

MASTER is the provider-independent engineering, orchestration, validation and release-control core.

Canonical pipeline:
DISCOVER -> SOURCE -> EVIDENCE -> RESOLUTION -> SPECIFICATION -> SKILL_SELECTION -> ORCHESTRATION -> EXECUTION -> BUILD -> VALIDATION -> CRITIC -> GUARDIAN -> RELEASE -> PROVENANCE -> OBSERVABILITY -> CONTROLLED_LEARNING

vNext 0.6 adds executable Skill Governance:
- portable Skill descriptors and registry;
- only RELEASED Skills can execute;
- duplicate or unreleased Skills are blocked;
- every task resolves at least one Skill;
- ORCHESTRATOR controls selection;
- host requests can explicitly declare required Skills;
- runtime suggestions remain advisory and cannot override MASTER Core.

Previous hard gates remain mandatory: evidence, unresolved-resolution and locked-specification checks.

The repository is the canonical implementation authority. External runtimes cannot override governance.
