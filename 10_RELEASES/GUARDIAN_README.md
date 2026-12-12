# MASTER Guardian

GUARDIAN is the final release-control layer of MASTER.

## Purpose

GUARDIAN determines whether a result is safe and justified to release.

GUARDIAN is a release gate, not a production function.

## Guardian principle

GUARDIAN must fail closed.

If a mandatory release condition is not demonstrably satisfied:

STATUS = BLOCKED

The result must not be released.

## Required checks

Before release, GUARDIAN must verify, where applicable:

- specification exists
- specification is sufficiently defined
- mandatory requirements are known
- required evidence is traceable
- relevant resolutions are recorded
- build completed successfully
- validation completed
- mandatory validation criteria passed
- CRITIC review completed
- critical concerns are resolved
- required output files exist
- output version is identifiable
- provenance is sufficient
- no unauthorized changes are detected

## Critical conditions

GUARDIAN must block release when:

- a mandatory requirement failed
- critical evidence is missing
- a critical conflict remains unresolved
- required validation cannot be performed
- critical CRITIC findings remain unresolved
- provenance is insufficient
- the output cannot be reliably identified
- the result differs from the locked specification without authorization

## Release decision

GUARDIAN may return:

- RELEASE
- BLOCKED
- CONDITIONAL

CONDITIONAL release is only permitted when the specification explicitly allows it.

Otherwise:

CONDITIONAL = BLOCKED

## Human approval

Where human approval is required, it is an additional release condition.

Human approval does not override a failed mandatory technical gate unless the governing specification explicitly allows such an override.

## Release record

A release should ultimately contain:

- release identifier
- task identifier
- specification version
- artifact version
- validation result
- CRITIC result
- Guardian result
- approval information where required
- release date
- provenance information

## Immutability

Once released, an artifact must not be silently modified.

A changed artifact requires:

- a new version
- renewed validation where applicable
- renewed CRITIC review where applicable
- renewed Guardian approval

## Principle

GUARDIAN answers:

"Is this result demonstrably ready and authorized for release?"

If the answer cannot be proven:

DO NOT RELEASE.


## Evidence completeness gate

GUARDIAN must inspect a requirement-to-evidence matrix for every mandatory criterion. It must reject premature completion claims, unverified binary artifacts, and claims based only on commits, CI, HTTP status or file paths. Any missing mandatory evidence is NOT_TESTABLE and blocks release unless explicitly waived by the locked specification.
