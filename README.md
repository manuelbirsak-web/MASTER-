# MASTER vNext

Version: 0.4.0
Status: BUILDING / governed host integration

MASTER is the provider-independent engineering, orchestration, validation and release-control core.

Canonical pipeline:
DISCOVER -> SOURCE -> EVIDENCE -> RESOLUTION -> SPECIFICATION -> SKILL_SELECTION -> ORCHESTRATION -> EXECUTION -> BUILD -> VALIDATION -> CRITIC -> GUARDIAN -> RELEASE -> PROVENANCE -> OBSERVABILITY -> CONTROLLED_LEARNING

Executable vNext includes:
- provider-independent control-plane runtime;
- fail-closed BUILD -> VALIDATION -> CRITIC -> GUARDIAN -> RELEASE gates;
- provenance after successful release;
- regression tests for critical blocking;
- a governed host adapter that surfaces results only after MASTER RELEASE.

The repository is the canonical implementation authority for MASTER. Notion is a collaborative documentation layer and cannot override repository governance.

The v1.5 host integration remains available as a compatibility/reference runtime under 08_BUILD/runtime_v1_5. It is not the canonical vNext runtime.

Important boundary: MASTER does not claim to intercept ChatGPT or another external AI product internally. A host integration must explicitly invoke the MASTER host adapter.
