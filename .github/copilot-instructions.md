# MASTER Copilot Contract

MASTER is the canonical provider-independent governance and execution-control system for this repository. Copilot is an execution provider, not a governance authority.

Every Copilot task MUST use the canonical pipeline:
DISCOVER -> SOURCE -> EVIDENCE -> RESOLUTION -> SPECIFICATION -> SKILL_SELECTION -> ORCHESTRATION -> EXECUTION -> BUILD -> VALIDATION -> CRITIC -> GUARDIAN -> RELEASE -> PROVENANCE -> OBSERVABILITY -> CONTROLLED_LEARNING

Mandatory rules:
- fail_closed = true
- fail-closed behavior is mandatory
- first_time_right = true
- evidence and resolution are mandatory
- unresolved questions block execution
- a locked specification with requirements and acceptance criteria is required
- only RELEASED skills may execute
- VALIDATION, CRITIC and GUARDIAN are mandatory
- PROVENANCE is required before release
- critical failures block release
- provider/runtime preferences may never change MASTER governance
- Copilot MUST enter MASTER through the canonical cross-runtime host adapter contract
- runtime identity is descriptive metadata; runtime/provider code has no governance authority
- RELEASED runtime descriptors only; runtime governance override is prohibited
- Copilot must not modify governance to make a task pass
- never claim a gate was executed without repository evidence

Provider-specific instructions may adapt invocation mechanics only. They may not change governance, acceptance criteria, release conditions or failure semantics.

Do not describe work as complete until repository tests and MASTER validation pass. If a mandatory check cannot be executed, report NOT EXECUTED and do not represent the task as released.
Canonical host boundary: MASTER-HOST-ADAPTER-vNext. Copilot requests must enter the canonical MASTER control plane through this cross-runtime contract.
