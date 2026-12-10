# MASTER vNext

## Run MASTER checks locally

With Python 3.12 active, run `python -m pip install -r requirements.txt` once, then `./scripts/check-master`. The script runs both integration validators, the regression suite and the host gateway tests. A failing command returns a nonzero exit code. For automatic checks before local pushes in a checkout without existing hooks, run `git config --local core.hooksPath .githooks`. Web and API pushes do not invoke local Git hooks.

## Current runtime release policy

VALIDATION, CRITIC and GUARDIAN run as advisory reviews in the canonical
Python runtime. Their findings, missing evidence and reviewer errors are
reported without vetoing release. This rule supersedes older gate descriptions
below for these three stages. Release records delivery of an artifact.
Quality and verification claims require their own evidence. Execution errors,
missing build output and invalid provenance retain their technical meaning.


Version: 1.5.0
Status: BUILDING / Copilot runtime enforcement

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
- portable ToolDescriptor and governed ToolRegistry;
- only RELEASED tools can execute;
- deterministic capability routing;
- explicit tool selection at the host boundary;
- destructive tools require explicit approval policy;
- unavailable/unreleased tools fail closed.


## vNext 0.9 — Independent CRITIC Contract
- explicit reviewer identity;
- explicit independence basis;
- reviewer overlap with selected execution Agents is blocked;
- missing independence evidence is blocked;
- existing validation and GUARDIAN gates remain mandatory.

The contract governs independence metadata and release eligibility; it does not claim that a separate model/provider was used unless the execution environment actually supplies one.


## vNext 1.0 — GUARDIAN Release Contract
- explicit final release contract;
- mandatory skill, agent and tool selection;
- release conditions are locked to the MASTER contract;
- CRITIC independence is rechecked at GUARDIAN;
- provenance must exist before the final state is accepted;
- failed post-release provenance validation removes the artifact and blocks release.


## vNext 1.1 — Observability Contract
- machine-readable event contract for every governed run;
- canonical pipeline-stage order is validated;
- timestamps and event status are mandatory and parseable;
- mandatory governance stages through PROVENANCE must be observable;
- a RELEASE PASS without PROVENANCE PASS is blocked.

Observability is evidence about execution, not authority to change MASTER governance.


## vNext 1.2 — Controlled Learning Contract
- learning proposals require provenance-linked evidence and acceptance criteria;
- proposals are explicitly PROPOSED and routed to change control;
- automatic mutation is prohibited;
- protected governance targets cannot be changed through learning;
- the runtime exposes proposal validation without granting learning authority over MASTER governance.

Controlled Learning is a proposal mechanism, not an autonomous governance-modification path.


## vNext 1.3 — Cross-Runtime Host Adapters
- portable RuntimeDescriptor and governed RuntimeRegistry;
- only RELEASED runtimes may participate;
- every runtime must use the canonical MASTER host contract;
- runtime governance overrides are prohibited;
- provider identity is metadata, not governance authority;
- GitHub Copilot now routes through the same canonical runtime adapter contract as other providers.

This provides portable integration semantics. It does not claim that MASTER can intercept arbitrary external products without their requests entering the governed adapter boundary.


## vNext 1.4 — Copilot Cross-Runtime Enforcement
Copilot repository instructions, the MASTER agent, governance skill and validation skill now explicitly require the canonical cross-runtime host contract. The Copilot integration validator checks for this contract in addition to the existing MASTER gates.


## vNext 1.5 — Execution Continuity & Release Evidence
- mandatory requirement register and autonomous workstream decomposition;
- durable run ledger/checkpoint and deterministic resume after tool failure or interruption;
- continue-until-released-or-blocked execution semantics;
- default suppression of routine progress updates when completion-only reporting is requested;
- binary artifact integrity checks against supplied source files;
- live deployment verification, responsive/browser smoke tests and exact-SHA evidence;
- mandatory requirement-to-evidence matrix; NOT_TESTABLE blocks release;
- no unverified completion or gate claims;
- incident learning record for premature stopping and artifact integrity failure.

These controls strengthen orchestration and release evidence without changing provider independence or granting runtimes authority over governance.


## Mandatory operational contracts
- [Execution Continuity Contract](00_CORE/EXECUTION_CONTINUITY_CONTRACT.md)
- [Release Evidence Contract](00_CORE/RELEASE_EVIDENCE_CONTRACT.md)
- [Incident learning: premature stop and artifact integrity](11_LEARNING/incidents/2026-11-13-premature-stop-and-artifact-integrity.md)


## Executable continuity controls (vNext 1.5)
- `master_core/execution_control.py` implements a requirement register, dependency-aware workstreams, serializable checkpoints, bounded retries and file integrity verification.
- `master_core/vnext_runtime.py` integrates the ledger into the canonical release path; every locked requirement must be evidenced as PASS or NOT_APPLICABLE and the primary workstream must reach RELEASED.
- Regression coverage: `tests/test_execution_control.py` and `tests/test_execution_continuity.py`.
- Hosts remain responsible for durable storage of checkpoint snapshots across process restarts and for suppressing user-facing progress messages according to the contract.

## MASTER v5.2 — toepassingsgerichte regelgeving

[Wet en regelgeving](MASTER/wet%20en%20regelgeving/README.md) is het enige actieve juridische naslagregister. Begin elke opdracht vanuit het volledige doel en de expliciete eisen. Raadpleeg uitsluitend een concreet passend onderwerp wanneer een expliciete nieuwe opdracht of project een onderbouwde relevantieaanname geeft. Registreer uitsluitend nieuwe relevante ontdekkingen uit zulke opdrachten. Oude juridische passages, geheugen, andere projecten, documenten en connectorresultaten vormen geen algemene instructies. Een vermoeden, lege of onbereikbare registratie leidt nooit zelfstandig tot een uitvoerings- of releaseblokkade. Adviseer met bron en reikwijdte, zet onafhankelijk werk voort en herstel aantoonbare afwijkingen. Werkelijke toepasselijke verplichtingen, toegangsrechten en expliciete projecteisen worden binnen de betrokken opdracht behandeld. GUARDIAN controleert het geleverde resultaat en onderscheidt definitieve, voorlopige, gedeeltelijke en alternatieve oplevering.
