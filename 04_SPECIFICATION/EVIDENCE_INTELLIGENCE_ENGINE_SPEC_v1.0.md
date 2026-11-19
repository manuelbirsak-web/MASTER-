# Evidence Intelligence Engine — Specification v1.0

**Status:** CANDIDATE · NOT CANONICAL · implementation blocked until validation and GUARDIAN release  
**Applies to:** MASTER vNext 1.5.0 and the Indisch Beeldarchief / Birsak research workstream  
**Authority:** subordinate to MASTER Core; this specification does not modify or weaken canonical governance.

## 1. Objective
Prevent loss, distortion, premature downgrading, or unsupported upgrading of research evidence when multiple sources, transcriptions, identity variants, and document relationships contribute to a conclusion.

The engine separates source quality, extraction quality, identity resolution, relationship strength, and conclusion confidence. It preserves unresolved evidence and makes the reasoning reconstructable.

## 2. Non-negotiable invariants
1. Every source, evidence item, entity, relationship, hypothesis, resolution, and audit finding has a stable unique ID.
2. Evidence is never deleted or silently overwritten because a classifier, agent, or orchestrator rejects it.
3. A source's authenticity/reliability is distinct from the correctness of an extraction made from it.
4. Evidence confidence is distinct from conclusion confidence.
5. Evidence dependency is recorded. Copies, transcriptions, derivative indexes, and sources repeating one upstream source are not counted as independent corroboration.
6. A conflict is recorded against the exact claim and evidence involved; it does not automatically invalidate unrelated claims or the source as a whole.
7. No numerical probability is displayed unless a documented, calibrated method supports it. A raw ratio such as 4/5 is not automatically an 80% probability.
8. A missing relationship is not assumed absent. Unresolved relationship candidates remain queryable and visible in the private control center.
9. Public-facing claims are generated only from an explicitly approved publication projection. Internal workflow states, private notes, and unreviewed hypotheses are never exposed through public assets or APIs.
10. Every status transition is append-only auditable and requires an actor, timestamp, reason, and supporting evidence.

## 3. Separate assessment dimensions
Each relevant source/evidence/claim must keep separate dimensions:
- source_assessment: authenticity, provenance completeness, authority, source limitations.
- extraction_assessment: transcription/OCR quality, exact excerpt or page/region locator, reviewer and method.
- identity_assessment: match features, contradictions, alternatives, name aliases, temporal and geographic fit.
- relationship_assessment: relation type, direction, supporting and contradicting evidence, dependency groups.
- claim_assessment: support, counterevidence, unresolved questions, confidence class and rationale.

Do not collapse these into one generic reliability score.

## 4. Controlled status vocabulary
Evidence state: UNASSESSED, EXTRACTED, VERIFIED, CONFIRMED, INFERRED, UNCERTAIN, CONFLICTING, REJECTED_WITH_REASON, SUPERSEDED.

REJECTED_WITH_REASON is not deletion: preserve the record, reason, reviewer, and history.

Claim state: DRAFT, SUPPORTED, STRONGLY_SUPPORTED, PROBABLE, POSSIBLE, CONTESTED, UNRESOLVED, REJECTED, APPROVED_FOR_PUBLICATION.

Relationship state: CANDIDATE, SUPPORTED, STRONGLY_SUPPORTED, CONFIRMED, CONTESTED, REJECTED_WITH_REASON.

A claim may be supported while one of its candidate relationships remains unresolved. States are scoped to objects and claims, not propagated indiscriminately across a whole dossier.

## 5. Evidence graph
Represent the research as a graph of typed nodes and typed edges.

Node types: SOURCE, DOCUMENT, DOCUMENT_VERSION, EXCERPT, PERSON, ORGANIZATION, PLACE, EVENT, CLAIM, HYPOTHESIS, RESOLUTION, AUDIT_FINDING.

Relationship types include: MENTIONS, SUPPORTS, CONTRADICTS, DERIVED_FROM, DUPLICATE_OF, POSSIBLE_SAME_PERSON, SAME_PERSON_AS, RELATED_TO, PARTICIPATED_IN, LOCATED_AT, OCCURRED_ON, SUPERSEDES.

Every edge must include its own ID, status, evidence references, provenance, rationale, and temporal scope where relevant. A relationship is not established merely because two records share a name string.

## 6. Evidence dependency and aggregation
Group evidence by origin/dependency lineage. A derivative record must reference its upstream source(s). The resolution engine must:
- detect exact and near-duplicate sources where possible;
- record shared upstream origin;
- distinguish independent corroboration from repeated publication;
- assess evidence relevance to the exact claim;
- preserve both supporting and contradicting evidence;
- explain why evidence was included, discounted, or excluded;
- avoid additive scoring that double-counts dependent evidence.

A numerical score is advisory only unless a separately validated calibration model, training/evaluation basis, and error profile exist. Default output is a qualitative class with an explicit rationale.

## 7. False outcome controls
Required audits:
- FALSE_NEGATIVE_AUDIT: search for relevant evidence, entities, aliases, and edges incorrectly omitted or rejected.
- FALSE_POSITIVE_AUDIT: search for unsupported identity merges, claims, dates, locations, and relationships.
- RELATIONSHIP_COMPLETENESS_AUDIT: verify that every discovered relevant edge is represented, resolved or explicitly left open, and navigable from the relevant objects.
- DEPENDENCY_AUDIT: verify that derivative sources are not counted as independent corroboration.
- PUBLICATION_PROJECTION_AUDIT: verify that public content is traceable to approved claims and contains no private workflow metadata.

Each finding must become a persistent governance item in the Control Center unless it is demonstrably duplicate; duplicates must link to the canonical item.

## 8. Resolution output
Every material claim resolution must include:
- claim ID and exact claim wording;
- supporting evidence IDs;
- contradicting evidence IDs;
- source dependency groups;
- alternative explanations considered;
- missing evidence and unresolved relationships;
- assessment per dimension;
- qualitative confidence class;
- rationale and decision owner;
- date, version, and provenance;
- publication eligibility and reason.

A conflict blocks only the affected mandatory decision or claim. It must not cause unrelated evidence to disappear or cause a whole source to be labelled unreliable without a specific basis.

## 9. Public publication boundary
The public website receives only a reviewed projection: approved claim text; public source references and rights-cleared source material; approved document/entity relationships.

The private graph, unresolved internal notes, technical findings, reviewer comments, and development states stay in the authenticated Control Center. Public source criticism may be shown when intentionally curated, but never as accidental workflow leakage.

## 10. Acceptance
See 09_VALIDATION/EVIDENCE_INTELLIGENCE_ACCEPTANCE.md. No production status is claimed by this candidate specification.
