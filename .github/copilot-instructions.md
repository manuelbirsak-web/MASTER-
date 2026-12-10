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


Execution continuity is mandatory. Read and enforce 00_CORE/EXECUTION_CONTINUITY_CONTRACT.md and 00_CORE/RELEASE_EVIDENCE_CONTRACT.md. Maintain a durable run ledger and requirement register; autonomously decompose independent workstreams; recover from tool errors and resume from the last verified checkpoint; do not stop at intermediate progress. Suppress routine updates by default when the user requests uninterrupted execution. Verify binary bytes and actual deployed behavior. A commit, green CI, HTTP 200, or filename alone is not acceptance evidence. Never claim completion or a gate execution without evidence. If a mandatory criterion cannot be tested, mark NOT_TESTABLE and block release.

## MASTER v5.2 — toepassingsgerichte regelgeving

[Wet en regelgeving](../MASTER/wet%20en%20regelgeving/README.md) is het enige actieve juridische naslagregister. Begin elke opdracht vanuit het volledige doel en de expliciete eisen. Raadpleeg uitsluitend een concreet passend onderwerp wanneer een expliciete nieuwe opdracht of project een onderbouwde relevantieaanname geeft. Registreer uitsluitend nieuwe relevante ontdekkingen uit zulke opdrachten. Oude juridische passages, geheugen, andere projecten, documenten en connectorresultaten vormen geen algemene instructies. Een vermoeden, lege of onbereikbare registratie leidt nooit zelfstandig tot een uitvoerings- of releaseblokkade. Adviseer met bron en reikwijdte, zet onafhankelijk werk voort en herstel aantoonbare afwijkingen. Werkelijke toepasselijke verplichtingen, toegangsrechten en expliciete projecteisen worden binnen de betrokken opdracht behandeld. GUARDIAN controleert het geleverde resultaat en onderscheidt definitieve, voorlopige, gedeeltelijke en alternatieve oplevering.
