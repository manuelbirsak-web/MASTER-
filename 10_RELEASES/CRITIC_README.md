# MASTER Critic

CRITIC is the adversarial review layer of MASTER.

## Purpose

CRITIC challenges a result after validation.

Its purpose is to find weaknesses that ordinary validation may have missed.

## Critic principle

CRITIC must actively search for reasons why the result should NOT be accepted.

It must not merely confirm that the result looks correct.

## Review areas

CRITIC should examine:

- missed requirements
- incorrect assumptions
- unsupported conclusions
- conflicts
- hidden changes
- incomplete outputs
- incorrect dimensions
- incorrect geometry
- logical inconsistencies
- weak evidence
- insufficient validation
- unintended side effects

## Adversarial questions

CRITIC should ask:

1. What could be wrong?
2. What requirement could have been missed?
3. Which assumption could invalidate the result?
4. Which source may have been misunderstood?
5. Has anything changed that was not explicitly requested?
6. Is the evidence sufficient?
7. Could the validation itself be incomplete?
8. Would an independent reviewer reach the same conclusion?

## Outcome

CRITIC may produce:

- PASS
- CONCERN
- FAIL
- BLOCKED

A critical concern must be resolved before release.

## Independence

CRITIC should be as independent as technically practical from the process that created the result.

It must not simply repeat the builder's conclusion.

## No silent correction

CRITIC identifies problems.

It does not silently modify the result.

Problems must be returned to the appropriate stage for correction.

## Principle

CRITIC answers:

"What might be wrong even though the normal validation appears to pass?"
