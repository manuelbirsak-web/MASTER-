# MASTER Build

This directory contains artifacts produced during controlled execution.

## Purpose

BUILD converts an approved specification into a concrete result.

Examples include:

- Layouts
- Drawings
- Calculations
- Reports
- Data outputs
- Documents
- Images
- Models
- Other project artifacts

## Build principle

BUILD must execute against the applicable specification.

The build process must not silently redefine the specification.

## Required inputs

A build should use:

- task identifier
- applicable evidence
- resolved decisions
- specification
- relevant knowledge
- execution instructions
- required output format

## Build record

Important build outputs should ultimately contain:

- unique identifier
- task identifier
- specification version
- input references
- build method
- producing specialist or process
- creation date
- version
- status
- output location

## Assumptions

Any assumption made during BUILD must be:

1. Explicitly identified.
2. Justified where possible.
3. Traceable to the affected output.
4. Available to VALIDATION.

An assumption must never be presented as verified fact.

## Reproducibility

Where technically possible, MASTER should preserve enough information to reproduce the build.

This includes:

- input versions
- specification version
- relevant configuration
- processing method
- software or model version
- important parameters

## Build states

Use explicit states such as:

- CREATED
- IN_PROGRESS
- COMPLETE
- FAILED
- SUPERSEDED

COMPLETE does not mean ACCEPTED.

Acceptance is determined by VALIDATION.

## Failure behaviour

If the build cannot satisfy a mandatory specification requirement:

STATUS = FAILED

The output must not be released as a valid result.

## Separation of duties

BUILD produces the result.

VALIDATION determines whether the result satisfies the requirements.

CRITIC challenges the result.

GUARDIAN controls release.

## Principle

BUILD answers:

"What concrete artifact has been produced from the specification?"

It does not answer:

"Is this artifact correct and ready for release?"
