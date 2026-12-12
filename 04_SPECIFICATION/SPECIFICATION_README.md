# MASTER Specification

This directory contains the controlled specification that defines the required result.

## Specification principle

A specification translates resolved requirements into explicit, testable conditions.

A specification is not a suggestion or interpretation.

## Specification must define

Where applicable:

- objective
- scope
- required result
- dimensions
- constraints
- exclusions
- dependencies
- acceptance criteria
- required output format
- validation requirements

## Requirement classes

Use these categories:

- MANDATORY — must be satisfied
- CONDITIONAL — applies when its condition is met
- PREFERRED — desirable but not mandatory
- INFORMATIONAL — does not determine acceptance

## Locking

Before execution, mandatory requirements must be sufficiently defined.

A specification may be marked:

STATUS = LOCKED

only when:

- required evidence exists
- relevant conflicts are resolved
- mandatory requirements are explicit
- acceptance criteria are testable
- critical ambiguity has been removed

## Change control

After specification lock:

1. Changes must be explicit.
2. The affected requirement must be identified.
3. The reason for the change must be recorded.
4. Affected build and validation work must be reassessed.

## No silent changes

MASTER must never:

- remove a requirement without recording it
- alter a dimension without justification
- reinterpret a mandatory requirement without resolution
- substitute a different output because it is easier to produce
- declare success based on similarity alone

## Acceptance

A result is acceptable only when all applicable mandatory acceptance criteria pass.

Failure of a critical criterion means:

STATUS = BLOCKED

## Principle

SPECIFICATION answers:

"What exactly must the result satisfy?"

It becomes the contract against which BUILD, VALIDATION, CRITIC and GUARDIAN operate.
