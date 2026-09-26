# MASTER vNext

Version: 0.3.0
Status: BUILDING / executable control-plane implementation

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

Executable vNext now includes a provider-independent control-plane runtime in
master_core/vnext_runtime.py. Domain execution is injected explicitly; the
runtime does not silently select a provider.

The repository is the canonical implementation authority for MASTER. Notion is a collaborative documentation layer and cannot override repository governance.

The v1.5 host integration remains available as a compatibility/reference runtime under 08_BUILD/runtime_v1_5. It is not the canonical vNext runtime.

Important boundary: this repository does not intercept ChatGPT or another host by itself. A host adapter must invoke the control plane to enforce MASTER on incoming tasks.
