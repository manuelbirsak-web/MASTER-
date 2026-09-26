# MASTER Agent Contract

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