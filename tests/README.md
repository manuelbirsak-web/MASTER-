# MASTER Tests

## Purpose

The tests directory contains automated tests that verify the integrity and reliability of MASTER.

Tests must support the fail-closed principle.

A failed critical test must prevent progression or release.

---

## Test Categories

MASTER tests cover at minimum:

1. configuration integrity
2. data model integrity
3. fail-closed behavior
4. traceability
5. provenance
6. status transitions
7. specification controls
8. validation controls
9. critic controls
10. guardian controls
11. release controls

---

## Configuration Tests

Configuration tests verify:

- required configuration exists
- configuration is syntactically valid
- system identity is present
- version is valid
- required principles are enabled
- pipeline is complete
- required gates are enabled
- provider independence is preserved
- unexpected billing is prohibited

---

## Data Model Tests

Data model tests verify:

- required object types are defined
- object identity rules exist
- provenance rules exist
- required relationships exist
- requirement classes are defined
- evidence confidence values are valid
- validation statuses are valid
- release states are valid

---

## Fail-Closed Tests

Fail-closed tests verify that MASTER blocks progression when:

- required evidence is missing
- required evidence is conflicting
- required resolution is missing
- mandatory requirements are undefined
- validation fails
- critical critic findings remain unresolved
- guardian checks fail
- provenance is incomplete

MASTER must never silently convert these conditions into success.

---

## Traceability Tests

Traceability tests verify that:

- decisions reference supporting evidence
- specifications reference requirements
- requirements have traceable origins
- executions reference specifications
- artifacts reference executions
- validations reference artifacts and specifications
- critic reviews reference the evaluated result
- guardian reviews reference the complete release chain
- releases reference the approved artifact and review chain

---

## Status Transition Tests

Status transition tests verify that objects cannot skip mandatory states or gates.

Invalid transitions must be rejected.

A released artifact must not be modified without creating a new version.

---

## Release Tests

Release tests verify that a release cannot occur unless all mandatory release conditions are satisfied.

At minimum:

- specification is valid
- mandatory requirements are satisfied
- artifact is complete
- validation passes
- critical critic findings are resolved
- guardian checks pass
- provenance is complete
- version information is consistent
- unauthorized changes are absent

---

## Test Independence

Tests must not depend solely on the component being tested.

Where practical, critical validation must use independent checks.

A component must not be allowed to declare its own result valid without independent verification.

---

## Cost Constraint

The core test suite must not require a paid external service.

Tests must be executable locally and, when configured, through CI.

Unexpected external costs must never be required for normal testing.

---

## Test Failure

A failed critical test results in:

BLOCKED

The system must not release an artifact while a critical test failure remains unresolved.

---

## Reproducibility

Tests must be deterministic where practical.

Test inputs, expected results, and relevant versions must be identifiable.

Test results must be traceable to the tested version of MASTER.

---

## Future Test Structure

The implementation may use structures such as:

- unit tests
- integration tests
- schema validation
- invariant tests
- regression tests
- adversarial tests
- release-gate tests

The exact implementation is defined later.

---

## Principle

Tests exist to provide evidence that MASTER behaves according to its constitution, system rules, data model, and release controls.

Tests must verify behavior.

Documentation alone is not considered proof of correct behavior.
