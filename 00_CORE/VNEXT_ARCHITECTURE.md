# MASTER vNext — Canonical Architecture

Version: 0.2.0

MASTER is a provider-independent governed execution system. It is not merely an AI prompt, agent collection, or runtime wrapper.

## Canonical control plane

DISCOVER → SOURCE → EVIDENCE → RESOLUTION → SPECIFICATION → SKILL_SELECTION → ORCHESTRATION → EXECUTION → BUILD → VALIDATION → CRITIC → GUARDIAN → RELEASE → PROVENANCE → OBSERVABILITY → CONTROLLED_LEARNING

The stages are governance stages. A runtime may implement them differently, but may not remove, reorder, weaken, or bypass mandatory gates.

## Authority hierarchy

1. MASTER Core — absolute governance authority
2. ORCHESTRATOR — execution planning and routing
3. Skills — procedural contracts
4. Agents — execution implementations
5. Tools/MCP — capabilities
6. Runtimes/adapters — implementation mechanisms
7. External platforms — no authority over MASTER governance

## Quality invariant

Different providers or runtimes may vary in model, latency and wording. They must preserve the same:
- governing constraints
- required evidence
- execution contract
- validation contract
- CRITIC requirements
- GUARDIAN requirements
- release conditions
- provenance obligations

## Core invariants

- provider_independent = true
- first_time_right = true
- fail_closed = true
- provenance_required = true
- traceability_required = true
- validation_required = true
- critic_required_when_specified = true
- guardian_required = true
- block_on_critical_failure = true
- automatic_self_modification = false
- runtime_may_vary = true
- governance_may_not_vary_by_runtime = true

## Separation of duties

ORCHESTRATOR plans and routes.
SKILLS define how a procedure must be performed.
AGENTS execute.
TOOLS provide capabilities.
VALIDATION tests against the locked specification.
CRITIC attacks the result.
GUARDIAN controls release.

No layer may silently assume the authority of another layer.

## Learning

Controlled learning may propose changes. It may never silently modify canonical governance. A change requires specification, validation, CRITIC and GUARDIAN before becoming authoritative.


## Execution continuity and evidence enforcement (vNext 1.5)
The canonical architecture includes a mandatory run ledger, requirement register, workstream dependency/state control, serializable checkpoints, bounded retries, binary artifact verification and evidence-gated release. `master_core/execution_control.py` provides the executable contract; `vnext_runtime.py` binds the ledger to the primary execution path. The host/runtime adapter is responsible for persisting snapshots across process restarts and honoring completion-only reporting preferences. Missing mandatory evidence blocks release.
