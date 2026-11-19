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
