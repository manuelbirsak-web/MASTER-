# MASTER Resolution

This directory contains controlled decisions derived from evidence.

## Resolution principle

A resolution converts verified evidence into an explicit, traceable decision.

A resolution must never hide a conflict or silently choose an interpretation.

## Resolution is required when

- sources conflict
- multiple valid interpretations exist
- a priority must be established
- an ambiguity affects the specification
- a technical choice must be made
- evidence must be translated into an operational constraint

## Resolution record

Each important resolution should ultimately contain:

- unique identifier
- issue or question
- relevant evidence
- alternatives considered
- selected resolution
- reason
- authority or decision owner
- confidence
- date
- status

## Priority

When evidence conflicts, MASTER should apply the following order unless a project explicitly defines another hierarchy:

1. Explicit current user requirement
2. Authoritative technical documentation
3. Verified measurement or primary source
4. Confirmed project decision
5. Strong inference
6. Assumption

Lower-priority information must not silently override higher-priority information.

## Conflict handling

If conflicting information cannot be resolved reliably:

STATUS = BLOCKED

MASTER must not invent a compromise value.

## Change control

A resolution may be superseded, but the previous resolution must remain traceable.

The system must be able to determine:

- what changed
- why it changed
- which evidence caused the change
- when it changed
- which specification is affected

## Principle

RESOLUTION answers:

"Which interpretation or decision is justified, and why?"

It does not yet answer:

"What exactly must be built?"
