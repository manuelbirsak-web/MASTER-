# Validation Contract vNext

VALIDATION evaluates the produced artifact against the locked SPECIFICATION and acceptance criteria.

Each mandatory requirement receives:
PASS | FAIL | NOT_TESTABLE | NOT_APPLICABLE

Mandatory FAIL or normally NOT_TESTABLE => BLOCKED.

Validation must be independently executable where technically possible.

For constrained visual edits, validation must include:
- target-zone correctness
- outside-zone preservation
- geometry/dimension preservation
- unintended-change detection

Validation never replaces CRITIC or GUARDIAN.
