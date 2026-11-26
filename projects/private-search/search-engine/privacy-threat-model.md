# PRIVATE SEARCH — Privacy and security threat model

Status: ENGINEERING BASELINE · NOT AN INDEPENDENT SECURITY ASSESSMENT
Review date: 2026-11-26
Scope: local search UI/API, federated providers, crawler, media probe, Tika parser, ingestion, OpenSearch/Solr and operational host.

## Assets and trust boundaries

| Asset | Security/privacy property | Trust boundary |
|---|---|---|
| Search query | Confidentiality; no default history | Browser → local loopback API → optional external provider |
| Provider credentials | Confidentiality and least privilege | Runtime secret store → provider adapter |
| Source registry | Integrity; explicit permission decisions | Owner-reviewed registry → crawler/ingestion |
| Crawled documents and media | Integrity, provenance, bounded processing | Untrusted public network → crawler/media probe → parser/index |
| First-party index | Access control, integrity, retention and suppression | Local service network → UI/API and operator tools |
| Audit and run evidence | Integrity without query/PII leakage | CI, repository and production operator |

## Data-flow rules

1. Local search queries go to the loopback API and first-party index by default. Query forwarding to SearXNG is off unless the user explicitly opts in; the UI discloses that external providers receive the query.
2. The crawler accepts only explicit HTTPS seeds on exact approved registry domains. Robots failure is fail-closed. Each request and redirect is revalidated.
3. DNS answers are resolved and validated immediately before socket connection; the HTTPS transport connects to the validated IP while retaining TLS hostname verification.
4. The host egress guard restricts the dedicated crawler UID to configured DNS resolvers, Tika `127.0.0.1:9998`, and public destinations; reserved/private/loopback ranges are rejected. The crawler and media probe must be launched through wrappers that require the firewall readiness marker.
5. The Tika service binds to loopback, has resource limits, read-only root filesystem and bounded input/output. It receives bytes, not arbitrary remote URLs.
6. Ingestion rechecks source approval and suppression decisions and records source ID, original/canonical URL, timestamp, content hash and extraction provenance.
7. External media previews are never fetched automatically by the browser. Explicit click is required; preview fetch is HTTPS-only and sends no referrer.

## Threat register

| ID | Threat | Primary controls | Residual risk / evidence needed |
|---|---|---|---|
| T-01 | Query disclosure to external providers | External forwarding default-off; explicit toggle and UI disclosure; no query-history persistence | Verify provider-side retention and privacy for each enabled engine; no production log audit yet |
| T-02 | SSRF and DNS rebinding | Exact host allowlist; public DNS validation; pinned-IP TLS transport; redirect revalidation; dual-stack host egress firewall | Firewall passed disposable CI only; production host install/persistence and network segmentation pending |
| T-03 | Malicious PDF/parser exploit | Tika loopback-only, bounded input/output, resource limits, read-only root, no remote fetch | Fuzzing, malformed-file corpus, image/container digest and SBOM review pending |
| T-04 | Crawl trap/resource exhaustion | Explicit seeds, robots fail-closed, per-host delay, response size/type limits, bounded extraction | No sustained crawl budget/backoff simulation or adversarial trap suite yet |
| T-05 | Unauthorized collection/republication | Reviewed source registry, explicit approval, terms/robots/opt-out metadata, pending-by-default candidates | Real source owner/legal approval and real crawl acceptance pending |
| T-06 | Poisoned or hostile index content | HTML parser extracts text; UI uses `textContent`; URL validation before links; ingestion validates source policy | Browser regression now verifies HTML/script injection, javascript: URLs, credential-bearing URLs and HTTP-only media are not rendered as active content (workflow #410); broader exploit corpus and index access-control review pending |
| T-07 | Takedown bypass or reintroduction | Suppression registry checked during ingestion; live delete-by-query test; per-source retention workflow | Production schedule, snapshot/backup purge and audit SLA pending |
| T-08 | Unauthorized index/API access | Loopback binding, Host/Origin checks, no public bind by default | Production authentication and host-level access-control design required before any network exposure |
| T-09 | Supply-chain compromise | Version-pinned components and explicit license inventory | Immutable image digests, SBOM, signature verification and vulnerability scanning pending |
| T-10 | Operational log leakage | Query logging disabled; no request-body logging; no-store response policy | Production OS/container/proxy log configuration and retention audit pending |

## Abuse cases to keep blocked

- No crawling behind login, paywall, CAPTCHA, IP block or other access control.
- No use of provider search results as implied permission to crawl the underlying source.
- No automatic browser image preview requests.
- No public API binding or paid provider/service activation without owner approval.
- No release while any critical requirement, independent CRITIC or GUARDIAN gate is open.

## Validation evidence

- Workflow #374: 92 Python tests, desktop/iPhone Playwright, dual-stack egress runtime smoke, live Tika PDF parsing, local search/category/filter integration, external opt-in, synthetic suppression/retention and scale benchmark passed on disposable GitHub Actions infrastructure.
- The egress smoke specifically proves arbitrary loopback is blocked, Tika port 9998 is reachable, public HTTPS is reachable, and an explicit IPv6 DNS resolver rule is installed.
- This evidence does not prove production host configuration, real-source permission, legal compliance, or independent MASTER governance approval.

## Required before release

1. Approve and document exact source scopes and operator contact.
2. Install and persist host egress rules on the actual target host; verify after reboot.
3. Complete malformed-file/fuzz, crawl-trap, auth/access-control and supply-chain testing.
4. Configure production logging, access controls, backups, retention and takedown SLA.
5. Obtain independent legal/owner review of component licenses, provider terms and media rights.
6. Run the actual MASTER CRITIC and GUARDIAN gates and attach immutable evidence.

Decision: NOT RELEASED.
