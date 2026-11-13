# MASTER Validation

This directory defines how MASTER verifies produced results.

## Purpose

VALIDATION determines whether a produced result satisfies the applicable specification.

A completed build is not automatically a valid result.

## Validation principle

Validation must be based on explicit acceptance criteria.

Whenever technically possible, validation should be independent from the process that produced the result.

## Validation inputs

Validation should use:

- task identifier
- specification version
- acceptance criteria
- relevant evidence
- applicable resolutions
- produced artifact
- build metadata

## Validation categories

Validation may include:

- Requirement validation
- Geometric validation
- Dimensional validation
- Logical validation
- Data validation
- Visual validation
- File integrity validation
- Completeness validation
- Consistency validation
- Traceability validation

## Requirement status

Each mandatory requirement should ultimately receive a clear status:

- PASS
- FAIL
- NOT_TESTABLE
- NOT_APPLICABLE

A mandatory requirement with status FAIL means:

STATUS = BLOCKED

A mandatory requirement with status NOT_TESTABLE normally also means:

STATUS = BLOCKED

unless the specification explicitly permits otherwise.

## Validation record

Each validation should ultimately contain:

- unique identifier
- task identifier
- specification version
- requirement tested
- test method
- expected result
- actual result
- status
- evidence
- validator
- date
- notes

## No self-certification

The fact that a specialist or build process claims that its output is correct is not sufficient validation.

Validation must independently evaluate the applicable acceptance criteria.

## Visual validation

When the result contains visual or spatial information, validation should verify, where applicable:

- required elements are present
- prohibited elements are absent
- dimensions are correct
- positions are correct
- orientation is correct
- geometry is consistent
- required areas remain accessible
- output matches the specification
- no unintended changes have been introduced

## Comparison

Where a reference or baseline exists, validation should compare the result against the correct authoritative reference.

Similarity alone is not sufficient.

The comparison must focus on the actual requirements.

## Critical failures

Critical failures must never be hidden by:

- averaging scores
- subjective judgement
- cosmetic improvements
- overall similarity
- manual approval alone

A critical failure blocks release.

## Validation outcome

Possible overall outcomes:

PASS
FAIL
BLOCKED
INCOMPLETE

Only PASS may proceed to the next release-control stage.

## Principle

VALIDATION answers:

"Does the produced result demonstrably satisfy the specification?"

It does not answer:

"Is the result aesthetically good?"

That distinction belongs to CRITIC.


## Artifact and deployment acceptance

Apply 00_CORE/RELEASE_EVIDENCE_CONTRACT.md. Validate actual artifact bytes and source identity; do not accept paths or filenames as proof. For websites, test the exact deployed SHA, asset responses/content types, responsive rendering, navigation and primary interactions. CI success and a deployment job are necessary but not sufficient. Missing mandatory evidence is NOT_TESTABLE and blocks release.
