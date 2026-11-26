# PRIVATE SEARCH — Search Engine Specification Baseline

Version: 0.1.0  
Date: 2026-11-25  
State: BASELINE FOR BUILD / NOT A PRODUCTION RELEASE

## 1. Purpose

Deliver one search experience that can query external engines and a first-party index, while allowing the operator to control infrastructure, source selection, indexing, ranking, privacy and provenance.

## 2. User-visible capabilities

1. General web search with merged, deduplicated results.
2. Search categories for images, video, news, documents/files and social/forum sources where a lawful, reliable source adapter exists.
3. Filters for source/provider, content type, date, language and domain.
4. Direct navigation to the original/canonical source.
5. Media results that distinguish preview/thumbnail URLs from source/original asset URLs and record verified dimensions, MIME type, file size and fetch status when available.
6. Search results that disclose whether they came from an external provider or the first-party index.
7. Resilient partial results when one provider is unavailable.

## 3. Privacy and security

- No account required for basic search unless a later explicit feature requires one.
- No advertising identifiers, cross-site tracking or user profiling.
- Query logs disabled by default; operational logs must redact query strings, credentials and personal data unless a documented security/diagnostic need is approved.
- External provider forwarding is disabled by default; users must explicitly opt in because external providers receive search terms and apply their own retention policies.
- Define retention periods and access controls before production.
- Encrypt transport; protect API keys and crawler credentials through runtime secret management.
- Public search endpoints require abuse controls that do not become user tracking.
- Optional Tor/proxy egress is a later, isolated capability; it must not be used to bypass authentication, paywalls, robots directives or access controls.
- Threat model must cover SSRF, malicious HTML/files, parser exploits, poisoned sources, crawler traps, resource exhaustion and index injection.

## 4. Crawler and source policy

- Maintain an explicit source registry: source owner/domain, source type, allowed acquisition method, terms/robots review, crawl frequency, rate limit, data classes, retention and opt-out/takedown contact.
- Respect robots.txt, published terms and applicable legal requirements. Do not evade CAPTCHAs, logins, paywalls, IP blocks or other access controls.
- Apply per-host concurrency, request budgets, backoff, content-size limits and MIME allowlists.
- Store fetch provenance, status, timestamp, content hash, canonical URL and parser version.
- Support removal/suppression and re-crawl of corrected source records.
- Treat third-party search APIs as discovery providers, not as permission to crawl or republish their underlying content.

## 5. First-party index

Each indexed record should support, as applicable:
- stable internal record ID;
- original URL and canonical URL;
- source/provider identifier;
- title, snippet, extracted text and language;
- content type and MIME type;
- first-seen, fetched and last-verified timestamps;
- HTTP status and fetch error;
- content hash and duplicate cluster;
- media preview URL and original asset URL as separate fields;
- verified media width, height, duration, byte size and checksum;
- source-policy decision and provenance/evidence reference.

Do not assume OpenSearch or Solr is selected. Benchmark both against the same corpus and query set before locking the index technology.

## 6. Ranking and quality

Initial ranking must be explainable and testable. Candidate signals:
- textual relevance;
- source reliability and freshness;
- canonical/duplicate status;
- fetch and response health;
- verified media quality;
- language and user-selected filters.

No opaque personalization or per-user behavioral profile in the baseline.

## 7. Proposed component boundaries

- Search UI/API
- Query orchestration and provider adapters
- External provider connectors
- Source registry and discovery queue
- Crawler/fetch scheduler
- Parsing and enrichment
- Media metadata and original-asset resolver
- Deduplication/canonicalization
- First-party index
- Ranking and result federation
- Privacy/security/observability controls

## 8. Acceptance criteria

A release candidate must demonstrate:
- 100% of displayed results identify a source/provider and retain a navigable original/canonical URL where the provider supplies one.
- External and first-party results are distinguishable.
- Duplicate records are clustered or suppressed without deleting source provenance.
- Provider timeout/failure does not prevent other providers or the local index from returning results.
- External provider queries are sent only after an explicit user opt-in.
- Federated results retain provider/index provenance and deduplicate canonical URLs without silently discarding provenance.
- Search query strings and secrets are absent from default operational logs.
- Crawler requires an explicitly reviewed/approved source-registry entry and obeys robots.txt, configured host rate limits and source-policy decisions.
- Redirects are revalidated against the source allowlist and rate-limited per destination host.
- PDF fetches are clearly marked as unparsed until a sandboxed document parser is integrated.
- Media previews are never labelled original/full-resolution unless the underlying asset was fetched or verified.
- Remote image previews are never fetched automatically in the browser; an explicit user action is required, only HTTPS preview URLs are accepted, and the request sends no Referer.
- Application-level SSRF checks reject loopback, link-local, private and cloud metadata addresses; network-level egress controls must additionally prevent DNS-rebinding and resolution-time bypasses.
- Parser and crawler limits prevent unbounded response bodies, decompression bombs and runaway crawl traps.
- Mobile and desktop search flows pass browser tests.
- A reproducible benchmark report records relevance, coverage, latency, failure rate, duplicate rate and resource use.
- Every mandatory requirement maps to test evidence; NOT_TESTABLE blocks release.

## 9. Explicitly unresolved design decisions

These are open design questions, not blockers to preparing the prototype:
- OpenSearch versus Apache Solr.
- Apache Nutch versus a lighter custom fetcher / alternative crawler.
- Whether Brave API is enabled, subject to price and data-use terms.
- Hosting topology and deployment target.
- Exact scope and priority of media, forum and document discovery.
- Public multi-user service versus private single-user deployment.
- Retention defaults and optional query history (baseline: no query history).

## 10. Release policy

This specification authorizes repository-level design and reversible prototype preparation only. It does not authorize paid services, public exposure, domain purchases, production crawling, or processing restricted/private content. Production release requires a locked specification, evidence-based validation, independent CRITIC, GUARDIAN and provenance.
