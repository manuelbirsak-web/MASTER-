# MASTER vNext

Version: 0.5.0
Status: BUILDING / governance hardening

MASTER is the provider-independent engineering, orchestration, validation and release-control core.

Canonical pipeline:
DISCOVER -> SOURCE -> EVIDENCE -> RESOLUTION -> SPECIFICATION -> SKILL_SELECTION -> ORCHESTRATION -> EXECUTION -> BUILD -> VALIDATION -> CRITIC -> GUARDIAN -> RELEASE -> PROVENANCE -> OBSERVABILITY -> CONTROLLED_LEARNING

vNext 0.5 closes a critical implementation gap from the executable runtime:
- required evidence is now represented and checked;
- unresolved questions block route construction;
- a locked specification with requirements and acceptance criteria is mandatory;
- the host adapter converts incoming evidence/specification into governed MASTER objects;
- provenance schema is versioned to vNext 0.5;
- fail-closed tests cover missing evidence, unresolved resolution and missing specification.

The repository is the canonical implementation authority. Notion is collaborative/documentation infrastructure and cannot override MASTER governance.

External host products are not internally intercepted by this repository. Hard enforcement requires explicit invocation through the governed host adapter.

<!-- CI sync: gate-hardening test fixture correction -->
