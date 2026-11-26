# PRIVATE SEARCH — Retention and Takedown Policy

Status: IMPLEMENTED WORKFLOW / OWNER AND LEGAL REVIEW REQUIRED BEFORE PRODUCTION

## Baseline defaults

- Search queries: not persisted by the application; request logs are disabled.
- Crawled page content: no automatic expiry is configured yet. Production ingestion must not start until the owner selects a retention period per source/data class.
- Media candidates and verified media metadata: retained only with the corresponding indexed page and subject to the same source policy; no separate permanent media archive is enabled.
- Crawl output files: operator-managed local artifacts; delete after successful ingestion and required audit retention. Do not commit crawl output or personal data.
- Suppression decisions: retained as an audit trail with reason and ticket/reference. Suppression entries remain active until an explicitly reviewed reinstatement process is added.

## Takedown workflow

1. Record the request/reference and decision basis with `scripts/manage_suppressions.py`.
2. Add an exact URL, domain, or source ID suppression. Domain suppression applies to the domain and its subdomains.
3. Re-run ingestion with `--suppression-file suppression-registry.json` so matching content cannot be reintroduced.
4. Preview the current index impact with `scripts/apply_suppressions.py --registry suppression-registry.json`.
5. After review, apply deletion explicitly with `--apply`; retain the returned deletion count and ticket in the operational audit.
6. Re-run the preview and require zero matching documents.
7. Confirm crawler source registry permission state is no longer `approved` where the entire source is withdrawn.

## Operational controls

- No takedown or source approval is inferred by software. An authorized operator records the decision and reference.
- The index deletion operation is opt-in; the default command is preview-only.
- The suppression registry is fail-closed on malformed structure.
- Backup, snapshot and replica deletion/expiry must be configured separately for any production deployment.
- Production retention periods, legal basis, response SLAs, data-subject process and backup purge schedule require owner/legal approval.

## Current implementation boundary

The suppression registry, ingestion exclusion and OpenSearch preview/delete-by-query tools are implemented and unit-tested. No production source data exists in this prototype, so no real takedown has been applied. No retention TTL is configured because the required policy decision is not present in the approved baseline.
