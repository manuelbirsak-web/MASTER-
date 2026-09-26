---
name: master-code-review
description: Review MASTER changes for governance regressions, provider-parity violations, missing tests and release-gate bypasses.
---

# MASTER Code Review

Treat the repository's executable runtime as authoritative.

Review for:
1. provider-independent behavior;
2. fail-closed and first-time-right invariants;
3. evidence and locked-specification gates;
4. mandatory VALIDATION, CRITIC and GUARDIAN gates;
5. provenance and traceability;
6. Copilot-specific instructions that accidentally diverge from canonical MASTER semantics;
7. tests that prove both success and fail-closed behavior.

A passing model response is not evidence of correctness. Require executable tests and CI evidence.

Do not approve changes that weaken governance, bypass a gate, or move a required control from executable code into instructions alone.