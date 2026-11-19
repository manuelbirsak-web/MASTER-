# Control Center and Evidence Intelligence — Implementation Plan

**Workstream status:** SPECIFICATION CANDIDATE · IMPLEMENTATION NOT STARTED  
**Target repositories:** manuelbirsak-web/MASTER- (private governance/runtime) and manuelbirsak-web/nederlands-indie-fotoarchief (public static archive).

## 1. Repository audit findings (2026-11-19)
- The public archive is a static HTML site with inline CSS/JavaScript and supporting JSON snapshots.
- The public site is deployed by GitHub Actions to GitHub Pages from main.
- Existing checks include HTML/interface contract validation, Python unit tests, inline JavaScript syntax validation, browser end-to-end checks, accessibility checks, and a post-deployment smoke test.
- The archive contains separate research pages and source/data assets; METHODOLOGY.md already defines source hierarchy, source limitations, classification rules and rights handling.
- MASTER vNext 1.5.0 already defines separate SOURCE, EVIDENCE, RESOLUTION, VALIDATION, CRITIC, GUARDIAN, provenance and observability contracts.
- The MASTER data model currently lists the core execution objects but does not yet formalize a typed historical research graph or the separate operator work-item registry.

## 2. Critical hosting constraint
GitHub Pages is static hosting. A private dashboard or private research status dataset must not be placed in the public Pages artifact. A hidden page or client-side password would not secure it.

The authenticated host, identity provider, backend/data store, authorization model, secret management and deployment target must be selected and verified before any private dashboard is published. Until then, the secure dashboard deployment remains BLOCKED. Do not expose internal statuses in the public archive as a workaround.

## 3. Delivery sequence
A — Governance/specification: lock requirements; define typed evidence, graph edge and work-item schemas; add requirement-to-evidence traceability and immutable audit events.

B — Current archive baseline: preserve public main; record current tests; inventory public claims, source links, evidence references and research pages; identify existing relationship data and missing links without changing historical conclusions.

C — Evidence graph and resolver: build append-only evidence registry; implement source dependency groups and duplicate/derivative detection; implement entity aliases and candidate identity resolution; implement typed graph relationships with their own evidence and status; add false-positive, false-negative, dependency and relationship-completeness audits; keep numerical confidence disabled until calibration is independently validated.

D — Private Control Center: implement the private operator interface against authenticated APIs; add work queues, evidence/identity/relationship/conflict registers, audit history and filters; enforce server-side authorization on reads and writes; verify private data is absent from public artifacts and public endpoints.

E — Public projection: generate public content only from approved records; retain original source IDs, citations, document links and relevant relationship navigation; prevent internal workflow states and private notes from entering the public build; keep curated public source criticism separate from internal operational status.

F — Release: run schema, unit, integration, adversarial, security, accessibility, browser and deployment tests; perform independent CRITIC review; perform GUARDIAN evidence matrix and release gate; verify the exact deployed commit and private access controls; release only when every mandatory requirement has evidence.

## 4. No silent scope reduction
If an external authentication/backend capability is unavailable, report the precise blocker and keep the private dashboard unpublished. Do not replace it with a public or weakly protected static page.
