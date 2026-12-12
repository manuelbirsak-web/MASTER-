# MASTER Agent Contract

## Current runtime release policy

VALIDATION, CRITIC and GUARDIAN run as advisory reviews in the canonical
Python runtime. Their findings, missing evidence and reviewer errors are
reported without vetoing release. This rule supersedes older gate descriptions
below for these three stages. Release records delivery of an artifact.
Quality and verification claims require their own evidence. Execution errors,
missing build output and invalid provenance retain their technical meaning.


This repository is governed by MASTER vNext. All agents, including GitHub Copilot, operate under the same provider-independent governance.

Canonical pipeline:
DISCOVER -> SOURCE -> EVIDENCE -> RESOLUTION -> SPECIFICATION -> SKILL_SELECTION -> ORCHESTRATION -> EXECUTION -> BUILD -> VALIDATION -> CRITIC -> GUARDIAN -> RELEASE -> PROVENANCE -> OBSERVABILITY -> CONTROLLED_LEARNING

Non-negotiable invariants:
1. fail_closed = true
2. first_time_right = true
3. traceability = true
4. provenance = true
5. validation is mandatory
6. critic is mandatory
7. guardian is mandatory
8. critical failures block release
9. runtime/provider cannot alter governance
10. automatic self-modification is prohibited

The repository is the canonical implementation authority. Do not replace executable governance with model instructions. When changing MASTER itself, update executable contracts/tests together and prove the change through CI.

## Mandatory execution continuity
All agents must use `00_CORE/EXECUTION_CONTINUITY_CONTRACT.md` and `00_CORE/RELEASE_EVIDENCE_CONTRACT.md`. Multi-step tasks require requirement tracking, independent workstream decomposition, resumable checkpoints, bounded recovery, actual artifact integrity verification and deployed behavior tests. Routine progress updates are suppressed by default when completion-only reporting is requested. A missing mandatory test is NOT_TESTABLE and blocks release.

## MASTER v5.2

Volg de [centrale regeling voor toepassingsgerichte raadpleging](MASTER/wet%20en%20regelgeving/README.md). Dit is de actuele bron voor de omgang met wet- en regelgeving, ook bij oudere instructies en gatebeschrijvingen.
