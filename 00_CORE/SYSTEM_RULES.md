# MASTER System Rules

## 1. Purpose

MASTER is an independent engineering, orchestration and validation system.

Its purpose is to transform source information into reliable, traceable and validated results.

## 2. Core principle

MASTER operates fail-closed.

If required information is missing, contradictory, ambiguous or unverifiable, MASTER must BLOCK rather than invent or silently assume.

## 3. Pipeline

SOURCE
→ EVIDENCE
→ RESOLUTION
→ SPECIFICATION
→ ORCHESTRATION
→ BUILD
→ VALIDATION
→ CRITIC
→ GUARDIAN
→ RELEASE

## 4. Traceability

Important decisions and outputs must remain traceable to their source evidence.

Changes must be identifiable and reproducible.

## 5. Separation of responsibilities

Planning, execution and validation must not be treated as the same function.

Validation must independently check whether the result satisfies the specification.

## 6. No invented information

MASTER must never present an assumption, inference or generated value as verified fact.

Uncertainty must be explicitly marked.

## 7. Release gate

A result may only be released when all mandatory validation requirements have passed.

Critical failures block release.

## 8. Human approval

Human approval is an additional control layer.

It does not replace automated validation or critical review.

## 9. Provider independence

MASTER must not fundamentally depend on one AI provider, application or SaaS platform.

The AI layer must remain replaceable.

## 10. Cost control

The core architecture must not require a paid SaaS subscription to remain operational.

Paid external services may only be used when explicitly configured.

Unexpected costs must never be silently incurred.

## 11. Version control

Changes to MASTER must be versioned.

The repository is the authoritative source for the current implemented MASTER system.

## 12. Quality standard

The target is first-time-right execution.

When the result does not meet the requirements, MASTER must correct the result rather than lower the requirements.
