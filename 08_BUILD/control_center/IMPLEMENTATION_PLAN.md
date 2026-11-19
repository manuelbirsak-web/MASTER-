# Control Center and Evidence Intelligence — Implementation Plan

**Workstream status:** PRIVATE APP SCAFFOLD IMPLEMENTED · SECURITY/DEPLOYMENT GATES BLOCKED  
**Target repositories:** manuelbirsak-web/MASTER- (private governance/runtime) and manuelbirsak-web/nederlands-indie-fotoarchief (public static archive).

## 1. Repository audit findings (2026-11-19)
- The public archive is a static HTML site deployed to GitHub Pages from main.
- Existing site validation and archive source assets must remain unchanged.
- MASTER vNext 1.5.0 defines SOURCE, EVIDENCE, RESOLUTION, VALIDATION, CRITIC, GUARDIAN, provenance and observability contracts.
- Candidate typed evidence, relationship, dependency and governance schemas are in the stacked specification PR #19.

## 2. Implemented in this branch
- Separate Next.js application scaffold under `08_BUILD/control_center/app`; it is not referenced by the public Pages build.
- Server-side Supabase session client; email OTP sign-in allowlisted to the configured owner email.
- Auth callback verifies the authenticated Supabase user ID against CONTROL_CENTER_OWNER_USER_ID; non-owner sessions are signed out.
- Dashboard renders no private records before owner identity verification.
- Security response headers and no-index metadata.
- Dedicated Supabase SQL migration with owner_id scoping, row-level security, owner-only select/insert/update policies, and append-only audit_events table protected against update/delete.
- Work-item database constraints prevent VERIFIED/CLOSED without completion evidence and WONT_FIX_WITH_REASON without a reason.
- Dedicated GitHub Actions workflow to install and production-build the application on relevant changes.
- Owner-only development backlog: create/list work items, filter by lifecycle status, and change status with mandatory rationale and closure evidence.
- Typed evidence/object register for sources, documents, excerpts, people, organizations, places, events, claims, hypotheses, relationships, resolutions and audit findings.
- Relationship graph register with evidence references on each edge; source dependency register to distinguish independent origins from copies, transcriptions and derivative indexes.
- Conflict register requires a separate evidence-backed position for each side; the database rejects conflicts missing evidence on either side.
- Supabase SSR session-refresh middleware and owner-only OTP sign-in with account creation disabled.
- Read-only audit-history view; database triggers append a record on each work-item/research-object write.
- Owner-authenticated APIs check the session and owner UUID; write APIs reject requests without the configured exact Origin.
- Static security contract tests cover owner gates, RLS, evidence statuses, closure evidence, append-only audit and absence of service-role key in runtime source.
- GitHub Actions run 44517122273 passed both app-build and database-security jobs on the implementation source tree: Next.js production build, TypeScript/ESLint, six static security tests, PostgreSQL migrations, RLS owner-isolation and selected database invariants.
- A release evidence matrix records precisely what passed and what remains NOT_EXECUTED; the PostgreSQL service is a test harness with mocked Supabase Auth, not a live Supabase environment.
- No real research data or credentials are included.

## 3. Critical blockers — not released
- Supabase project has not been provisioned or configured.
- Owner account UUID/email and encrypted deployment environment variables have not been configured.
- SQL migration has not been applied to a live database; RLS has not been exercised against real sessions.
- No private hosting provider has been selected or deployment created.
- No browser, integration, penetration/security, backup/restore or mobile/desktop acceptance run has been performed.
- Replit's daily agent credit limit stopped its separate build attempt; the source scaffold is being maintained in this private repository instead.
- Independent CRITIC and GUARDIAN reviews remain NOT_EXECUTED.

## 4. Required next sequence
1. Run the new GitHub Actions app build and repair any failures.
2. Select/provision a private host and dedicated Supabase project.
3. Configure owner-only sign-in, redirect allowlist, encrypted secrets, database migration, RLS and backups.
4. Execute adversarial authorization tests (unauthenticated, wrong user, owner), audit immutability tests and data-leak checks.
5. Implement CRUD and evidence/identity/relationship/conflict modules against validated APIs.
6. Import project records only after schema mapping and provenance review; never seed real family data in development.
7. Keep public publication projection isolated; test that no private statuses, notes, or records enter public builds.
8. Perform independent CRITIC review and GUARDIAN release gate with evidence before deployment.

## 5. Release rule
Until all security, persistence, integration, acceptance, CRITIC and GUARDIAN gates pass, the Control Center remains BLOCKED for production. A source scaffold or green compile is not a production release.

## 6. Evidence review increment — PR #23 (2026-11-19)
- Added owner-authenticated evidence PATCH workflow with exact-Origin check, mandatory change rationale, type-specific status validation and atomic optimistic concurrency (updated_at compare-and-set).
- Evidence references and aliases are additive; this workflow does not expose a remove/replace operation.
- Added review controls to the private evidence register.
- Raw source ratings are stored as an append-only raw_ratings observation list. Original numerator, denominator, source wording, optional source reference and registration timestamp are preserved; no probability conversion is performed. Legacy raw_rating values are carried forward.
- Added strict allowlisting for assessment dimensions and qualitative values; arbitrary assessment keys and uncalibrated numeric confidence fields are rejected.
- Added static assertions for review API, append-only raw rating history and UI contract.
- Latest evidence-review implementation commit `6bceb468f080dce743fba92a5f608122d06dba5c` passed both GitHub Actions jobs: `app-build` and `database-security` (run `44562251591`). This validation predates the subsequent relationship-schema correction and therefore does not validate the current branch head.

## 7. Next implementation sequence
1. Re-run and inspect CI for the current PR #23 head after the relationship-schema correction; fix all failures before advancing.
2. Extend evidence review UI/API to append source/evidence references and aliases with explicit provenance.
3. Complete relationship-edge review lifecycle: status changes, counter-evidence, rejection reasons, validity dates, rationale and optimistic concurrency; database audit retains before/after snapshots.
4. Complete conflict resolution lifecycle: owner-scoped optimistic concurrency, verified resolution evidence, and preserved resolution history when a conflict is reopened or moved to another state.
5. Implemented the first automatic reassessment queue increment: database triggers enqueue new evidence against unresolved claims/hypotheses, newly registered unresolved items, open conflicts and contested relationships. Every item starts UNASSESSED; owner-only triage requires rationale, and REASSESSED closure requires reviewer note plus verified evidence. Extend next with false-positive, false-negative, dependency and relationship-completeness audit findings.
6. Add graph traversal and completeness queries; distinguish candidate edges from confirmed relationships.
7. Map and import existing project data only after source-to-schema mapping, stable IDs, duplicate/dependency analysis and provenance review.
8. Continue to treat live Supabase, hosting, adversarial access tests, public projection leak tests, browser/mobile acceptance, CRITIC and GUARDIAN as mandatory release blockers.


## 8. Relationship schema consistency correction (2026-11-19)
- Aligned `relationship-edge.schema.json` with the database/API lifecycle by allowing `SUPERSEDED`, which was already an accepted registry status but missing from the JSON Schema enum.
- Added a regression test proving `SUPERSEDED` is valid and `CONTESTED` requires a separate `contradicting_evidence_refs` list.
- Added migration 003 with database constraints for counter-evidence on CONTESTED relationships, rejection reasons on REJECTED_WITH_REASON relationships and valid date ranges.
- Added owner- and origin-guarded relationship PATCH API with optimistic concurrency, evidence-reference validation, status validation and mandatory change rationale. Database audit trigger records before/after state.
- Added relationship review controls to the UI, including counter-evidence and rejection rationale.
- Added owner-scoped conflict PATCH with optimistic concurrency and validation that resolution evidence exists; prior resolutions are retained in a history array when a later resolution is recorded, and resolution data is not cleared when reopening a conflict.
- Added migration 004 for a deduplicated reassessment queue. Database triggers enqueue review tasks on evidence additions, unresolved claims/hypotheses, open conflicts and contested relationships; relevance remains explicitly UNASSESSED.
- Added migration 005 to enforce append-only raw source-rating history at the database boundary, including carry-forward of legacy single-rating data. Direct authenticated database updates cannot remove, rewrite or shorten recorded ratings; newly appended observations must retain original scale/source wording and be explicitly UNVALIDATED. New ratings must use the structured raw_ratings array; legacy raw_rating remains readable and can only be migrated forward.
- Migration 005 also enforces append-only source references, evidence references and aliases. Existing entries cannot be removed, reordered or overwritten through direct database writes; additions remain possible with audit rationale.
- Migration 006 enforces immutable relationship endpoints, append-only supporting/counter-evidence, append-only source dependency members/origins/derivation chains, immutable conflict statements/position text, append-only evidence for both conflict positions and preserved conflict-resolution history. The relationship API now unions existing references with additions rather than replacing them.
- Added owner-only queue read/triage APIs and UI. Closing an item as REASSESSED requires relevance=RELEVANT, a reviewer note and verified evidence references; NOT_RELEVANT requires an explanation. Changes are audited and use optimistic concurrency.
- Added PostgreSQL integration coverage for contested relationship constraints, rejection of orphaned/cross-owner graph and conflict references, automatic reassessment triggers and evidence-backed queue closure, plus static contract checks for relationship/conflict review APIs.
- Current code/test head `9e66a8b8acbaec42e6f713e46546ca7fd143ff07` passed both GitHub Actions jobs in run `44616368080`: static security contracts, TypeScript/Next.js production build, all seven migrations, PostgreSQL RLS/audit checks, append-only rating/provenance guards, graph-history guards, reassessment integration tests and audit-finding API contracts.


## 9. Current implementation boundary (2026-11-19)
- Relationship review, conflict review and automatic reassessment queue increments are implemented in the feature branch. GitHub Actions run 44613745305 passed both app-build and database-security on head a755ded9892190279734af8289ef811e0119f641, including PostgreSQL migration/RLS/audit integration tests and the Next.js production build. A further database-level raw-rating immutability guard and direct-write regression tests have since been added and require a fresh CI run. Subsequent database guards for rating history, provenance arrays, graph references and conflict resolution history also require a fresh CI run.
- The app is still a source-level private Control Center scaffold. No live Supabase project, credentials, private host, deployed environment, browser/mobile acceptance, backup/restore exercise, independent CRITIC or GUARDIAN review exists.
- No source archive records have been imported. No public website changes were made in this workstream.
- Added migration 007 with an index for deterministic audit-finding keys.
- Added an idempotent integrity-audit candidate generator and dashboard. It detects exact normalized label/alias collisions, claims with a supporting status but no evidence references, and verified/extracted evidence not linked into the graph. Findings are stored as AUDIT_FINDING objects with stable keys; they are candidates only and never trigger identity merges, claim rejection or automatic false-positive/false-negative decisions. Source reads paginate and fail closed at the configured safety ceiling.
- Remaining: broader fuzzy duplicate/dependency audits, independent false-positive/false-negative adjudication, full graph queries, controlled archive import pipeline, live Supabase configuration, private hosting and production acceptance.
