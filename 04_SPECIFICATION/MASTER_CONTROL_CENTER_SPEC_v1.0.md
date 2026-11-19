# MASTER Governance & Development Control Center — Specification v1.0

**Status:** CANDIDATE · NOT CANONICAL · NOT DEPLOYED  
**Target:** Private operator workspace for the Indisch Beeldarchief / Birsak research project  
**Authority:** MASTER Core remains governing authority.

## 1. Purpose and audience
Provide the owner with one separate, authenticated control surface for all remaining development, research, evidence, relationship, conflict, and quality work. It is not part of the public historical narrative and must not interrupt public pages with internal workflow labels.

## 2. Mandatory separation
The public archive and the Control Center are separate security and publication domains.

Public archive:
- approved historical narratives and curated research;
- approved source documents and rights-compliant media;
- public citations, methodology and approved relationships.

Private Control Center:
- all open development tasks and defects;
- unresolved evidence, identity and relationship candidates;
- false-positive/false-negative findings;
- source and extraction review queues;
- validation, CRITIC and GUARDIAN records;
- private notes, decisions, run ledger and audit trail.

A hidden URL, robots.txt, noindex, client-side password, or obscurity is not authentication. Do not publish a static private dashboard or its data to the public GitHub Pages artifact.

## 3. Hosting/security gate
The current archive is deployed as a static GitHub Pages site. Static GitHub Pages assets cannot enforce per-user authentication or keep embedded data confidential.

Therefore:
- do not create a publicly deployed /admin, /beheer, or /control-center page containing private information;
- do not put private task/evidence data in the public repository, public JSON, JavaScript bundles, or public APIs;
- deploy the Control Center only after an authenticated hosting boundary and server-side authorization are verified;
- use least-privilege access, secure session handling, CSRF protection where applicable, server-side authorization on every data operation, and audit logging;
- keep secrets out of Git and client bundles;
- if the secure host/backend is not configured, the deployment state is BLOCKED, not complete.

## 4. Required modules
1. Overview — open items, blocked items, due/priority distribution, last verified run and release state.
2. Development backlog — features, defects, technical debt, dependencies and acceptance criteria.
3. Source & evidence review — source quality, extraction quality, excerpt/page locator, verification history.
4. Identity resolution — people, name variants, candidate matches, contradictory attributes and alternative candidates.
5. Relationship graph — document/person/event/place links; candidate vs verified relationships; missing-edge queue.
6. Conflict register — exact conflict, affected claim, evidence for each side, resolution owner and next action.
7. Quality & release — test runs, validation matrix, CRITIC findings, GUARDIAN decisions and deployment verification.
8. Audit history — append-only status transitions, edits, decisions, provenance and actor.
9. Discovery queue — potentially relevant but not yet resolved connections suggested by the evidence graph.

## 5. Universal work item contract
Every item must contain:
- stable ID and item type;
- title and precise description;
- status and priority;
- origin (source/evidence/run/requirement);
- affected entity/document/claim/edge IDs;
- owner or responsible component;
- next action and acceptance criteria;
- dependencies and blockers;
- created/updated timestamps;
- status-change history;
- evidence of completion and independent recheck.

Items are not closed merely because a code commit exists or an agent reports completion. Closure requires evidence, passing acceptance checks, and required CRITIC/GUARDIAN gates.

## 6. Status lifecycle
Work item: OPEN, TRIAGED, IN_PROGRESS, BLOCKED, READY_FOR_REVIEW, VERIFIED, CLOSED, REOPENED, WONT_FIX_WITH_REASON.

No automatic transition to CLOSED based on inactivity, confidence, or model output. Reopening preserves previous history.

## 7. Automation requirements
Automatically register findings when:
- a required source cannot be retrieved or verified;
- extraction confidence falls below its declared threshold;
- identity resolution has competing matches or material contradictions;
- a relationship candidate is discovered but not reviewed;
- a relevant graph edge is omitted from the public projection;
- validation, CRITIC, GUARDIAN, browser or deployment checks fail;
- an acceptance criterion is not testable;
- a public page references a missing, incorrect or unapproved asset.

Deduplicate only with a recorded link to the canonical item. Never discard a finding silently.

## 8. Operator experience
The owner must be able to filter by status, type, priority, person, document, event, source, milestone and responsible component. Each item must link directly to its underlying evidence and affected website page. The dashboard must show what remains, why it remains, and what exact evidence is needed to close it.

The dashboard must distinguish NOT_EXECUTED, NOT_TESTABLE, BLOCKED, FAIL, PASS and NOT_APPLICABLE.

Do not invent counts or show sample metrics as live project data.

## 9. Acceptance and release
Production release requires a locked hosting/security design, persistent storage, role verification, backup/recovery, audit trail, end-to-end tests, independent CRITIC review and GUARDIAN release approval.
