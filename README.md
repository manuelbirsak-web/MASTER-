# MASTER vNext

Version: 0.2.0
Status: BUILDING / architecture refresh

MASTER is the provider-independent engineering, orchestration, validation and release-control core.

Canonical pipeline:
DISCOVER -> SOURCE -> EVIDENCE -> RESOLUTION -> SPECIFICATION -> SKILL_SELECTION -> ORCHESTRATION -> EXECUTION -> BUILD -> VALIDATION -> CRITIC -> GUARDIAN -> RELEASE -> PROVENANCE -> OBSERVABILITY -> CONTROLLED_LEARNING

Core invariants:
- fail-closed
- first-time-right
- provider-independent
- traceability and provenance
- mandatory validation
- CRITIC and GUARDIAN gates
- no automatic governance changes
- runtime variation may not change governance
- unexpected billing prohibited

The repository is the canonical implementation authority for MASTER. Notion is a collaborative documentation layer and cannot override repository governance.

The v1.5 host integration remains available as a compatibility/reference runtime under 08_BUILD/runtime_v1_5. The canonical architecture is now vNext 0.2.
