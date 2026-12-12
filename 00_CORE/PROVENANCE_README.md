# MASTER Provenance

Provenance records the origin and history of important MASTER information and outputs.

## Purpose

Provenance allows MASTER to answer:

- Where did this information come from?
- Which source supports it?
- Which evidence was extracted?
- Which resolution was applied?
- Which specification used it?
- Which process produced the result?
- Which validation checked it?
- Which release approved it?
- What changed over time?

## Provenance chain

Important artifacts should be traceable through:

SOURCE
→ EVIDENCE
→ RESOLUTION
→ SPECIFICATION
→ BUILD
→ VALIDATION
→ CRITIC
→ GUARDIAN
→ RELEASE

## Identity

Important objects should ultimately have unique identifiers.

Examples:

- SRC-0001
- EVD-0001
- RES-0001
- SPEC-0001
- BUILD-0001
- VAL-0001
- CRIT-0001
- REL-0001

Identifiers must not be reused for unrelated objects.

## Versioning

Important changes must create an identifiable version or revision.

The system should preserve:

- previous version
- new version
- change reason
- timestamp
- actor or process
- affected objects

## Source references

An evidence item should reference its originating source.

A resolution should reference the evidence supporting it.

A specification should reference relevant resolutions and requirements.

A build should reference the specification used.

A validation should reference the artifact tested.

A release should reference the validated artifact.

## Integrity

Where technically practical, MASTER should use hashes or equivalent integrity mechanisms for important files.

This allows MASTER to detect whether an artifact changed after it was recorded.

## No orphan decisions

Important decisions must not exist without traceable justification.

If a decision cannot be connected to evidence, an explicit requirement or an authorized human decision, it must be marked accordingly.

## Historical preservation

Superseded information must not be silently deleted when it is relevant to understanding previous decisions.

The system should preserve the history needed to reconstruct why a previous result existed.

## Auditability

A reviewer should be able to reconstruct the important chain of reasoning without relying on hidden model context.

The repository and associated structured records should contain the necessary information.

## Principle

PROVENANCE answers:

"Where did this come from, what happened to it, and why does the current result exist?"
