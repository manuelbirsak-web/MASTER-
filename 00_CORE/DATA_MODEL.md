# MASTER Data Model

## Purpose

This document defines the core objects used by MASTER and their relationships.

The data model exists to ensure consistency, traceability, validation, and fail-closed operation.

---

## Core Objects

MASTER uses the following core objects:

1. TASK
2. SOURCE
3. EVIDENCE
4. RESOLUTION
5. SPECIFICATION
6. REQUIREMENT
7. EXECUTION
8. ARTIFACT
9. VALIDATION
10. CRITIC_REVIEW
11. GUARDIAN_REVIEW
12. RELEASE

---

## Object Chain

The normal object relationship is:

TASK
→ SOURCE
→ EVIDENCE
→ RESOLUTION
→ SPECIFICATION
→ REQUIREMENT
→ EXECUTION
→ ARTIFACT
→ VALIDATION
→ CRITIC_REVIEW
→ GUARDIAN_REVIEW
→ RELEASE

Not every task requires every object, but a missing required object must block progression.

---

## Identity

Every persisted object must have:

- unique ID
- object type
- creation timestamp
- version
- status
- provenance reference

IDs must remain stable once created.

An object must never silently change identity.

---

## Provenance

Every object that depends on another object must reference its source objects.

At minimum, provenance must allow MASTER to answer:

- where the object came from
- which source or evidence supports it
- which decision created it
- which specification it belongs to
- which artifact it affected
- which validation result evaluated it

Orphaned decisions and artifacts are not permitted.

---

## TASK

A TASK represents the requested objective.

A TASK contains at minimum:

- objective
- constraints
- status
- priority
- provenance
- required outputs

A TASK may reference one or more SOURCE objects.

---

## SOURCE

A SOURCE represents original provided information.

Examples:

- document
- image
- drawing
- measurement
- user instruction
- external reference

A SOURCE is not automatically considered factual.

SOURCE answers:

> What was provided?

---

## EVIDENCE

EVIDENCE represents an observation extracted or verified from one or more sources.

Evidence must reference its source.

Confidence values:

- VERIFIED
- CONFIRMED
- INFERRED
- UNCERTAIN
- CONFLICTING

EVIDENCE answers:

> What can we reliably establish?

---

## RESOLUTION

RESOLUTION represents a controlled interpretation or decision.

A RESOLUTION must reference the evidence supporting it.

Resolution priority:

1. explicit current user requirement
2. authoritative technical documentation
3. verified measurement or primary source
4. confirmed project decision
5. strong inference
6. assumption

Unresolved conflicts must result in BLOCKED status.

RESOLUTION answers:

> Which interpretation or decision is justified, and why?

---

## SPECIFICATION

SPECIFICATION defines the controlled requirements for the intended result.

A SPECIFICATION contains:

- requirements
- acceptance criteria
- constraints
- applicable resolutions
- lock status
- version

A locked specification must not be changed silently.

---

## REQUIREMENT

A REQUIREMENT is an individual condition that the result must satisfy.

Requirement classes:

- MANDATORY
- CONDITIONAL
- PREFERRED
- INFORMATIONAL

Mandatory requirements must be satisfied before release.

Each requirement must be traceable to its source, evidence, resolution, or explicit project decision.

---

## EXECUTION

EXECUTION represents the controlled execution of the approved plan.

It must reference:

- task
- specification
- execution plan
- responsible specialist or execution component
- resulting artifacts

Execution must not silently modify locked requirements.

---

## ARTIFACT

ARTIFACT represents a concrete produced result.

Examples:

- document
- drawing
- calculation
- dataset
- image
- report
- software
- configuration

ARTIFACT states:

- CREATED
- IN_PROGRESS
- COMPLETE
- FAILED
- SUPERSEDED

COMPLETE does not mean ACCEPTED.

Acceptance requires validation.

---

## VALIDATION

VALIDATION evaluates an artifact against the specification.

Validation statuses:

- PASS
- FAIL
- NOT_TESTABLE
- NOT_APPLICABLE

A validation record must reference:

- artifact
- specification
- requirements tested
- test method
- result
- evidence

Critical validation failures block progression.

---

## CRITIC_REVIEW

CRITIC_REVIEW performs adversarial review after normal validation.

The critic searches for:

- missed requirements
- unsupported assumptions
- contradictions
- hidden changes
- incomplete output
- geometry or dimensional errors
- logical errors
- weak evidence
- insufficient validation

Outcomes:

- PASS
- CONCERN
- FAIL
- BLOCKED

A critic must not silently repair the artifact.

---

## GUARDIAN_REVIEW

GUARDIAN_REVIEW is the final release-control assessment.

The Guardian verifies:

- specification status
- evidence
- resolutions
- artifact status
- validation
- critic result
- provenance
- file integrity
- version integrity
- unauthorized changes

Outcomes:

- RELEASE
- BLOCKED
- CONDITIONAL

CONDITIONAL release is only allowed when explicitly permitted by the specification.

---

## RELEASE

RELEASE represents an authorized final result.

A RELEASE must reference:

- approved artifact
- specification
- validation
- critic review
- guardian review
- release version
- provenance

A released artifact is immutable.

Changes after release require a new version and new validation path.

---

## Status Integrity

Status transitions must be controlled.

MASTER must never silently advance an object when:

- required evidence is missing
- a required decision is unresolved
- mandatory requirements are undefined
- validation has failed
- critical critic findings remain unresolved
- guardian checks fail
- provenance is incomplete

In all such cases MASTER must block progression.

---

## Fail-Closed Rule

If MASTER cannot establish that the required information, relationships, validation, or authorization exist, the system must return:

BLOCKED

It must not invent missing information or silently assume completion.
