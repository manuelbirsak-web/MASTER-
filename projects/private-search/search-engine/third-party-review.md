# PRIVATE SEARCH — Third-party component and provider review

Status: INVENTORY PARTIAL · LEGAL/OWNER APPROVAL REQUIRED BEFORE DISTRIBUTION OR PRODUCTION

| Component | Current use | License / terms basis | Review state |
|---|---|---|---|
| SearXNG | Local metasearch service; image tag `2026.11.23-a7163d091` | AGPL-3.0 | Version tag pinned; Docker Hub RepoDigest captured by CI: `sha256:a7fc607aa6723f5a8982105bcc5ffba4d1b9fc7c6922a31a88d6e4cba49ef12a`; image is pinned to tag plus digest. Copyleft/network-service applicability review still required |
| OpenSearch | Candidate first-party index and CI benchmark | Apache-2.0 | License identified; version/image provenance and security configuration review required |
| Apache Solr | Candidate index and CI benchmark | Apache-2.0 | License identified; version/image provenance and security configuration review required |
| Apache Tika | Local bounded PDF/document parser | Apache-2.0 | License identified; image digest/provenance and parser threat review required |
| Valkey | SearXNG cache dependency; updated to image tag `9.2.1-alpine3.24` | BSD-3-Clause | Updated local-dev Compose to published multi-platform index digest `sha256:3ad5a213cb1bc2fd4a113c89b6248a88655a6bf1dda69519d04e03cd3e3d2742`; exact pulled RepoDigest, SBOM and Grype result are pending the next CI run. Previous 9.2.0 image had Critical CVE-2026-4738 in zlib 1.3.2-r1. |
| Playwright | CI-only browser acceptance tooling | Apache-2.0 | Development/test dependency; not part of runtime service |
| Syft 1.57.2 | CI-only CycloneDX SBOM generation for digest-pinned images | Apache-2.0 | Official Linux AMD64 release archive checksum-verified before execution; no runtime dependency |
| Grype 0.122.0 | CI-only vulnerability scan of generated SBOMs | Apache-2.0 | Official Linux AMD64 release archive checksum-verified before execution; vulnerability database provenance/time retained with scan artifact |
| Python standard library | Crawler, API, ingestion, orchestration | PSF License | License identified; no third-party Python runtime package currently required |

## Container image pin evidence — reviewed 2026-11-26

- SearXNG Compose reference: `docker.io/searxng/searxng:2026.11.23-a7163d091@sha256:a7fc607aa6723f5a8982105bcc5ffba4d1b9fc7c6922a31a88d6e4cba49ef12a`.
- Valkey Compose reference (updated; CI verification pending): `docker.io/valkey/valkey:9.2.1-alpine3.24@sha256:3ad5a213cb1bc2fd4a113c89b6248a88655a6bf1dda69519d04e03cd3e3d2742`.
- OpenSearch Compose reference: `opensearchproject/opensearch:3.10.1@sha256:02358b2be62b268a404a54581184d027ac0dfa8f875be15fe4c4fa3f8884f464`.
- Solr Compose reference: `solr:10.1.0@sha256:3b75fc84c3222052b16b8b08dcacaefc581d50d7d9b930b3107ead1952ae4cef`.
- Tika Compose reference: `apache/tika:4.2.0@sha256:0f0fbd7f053a2a9941b816ce6d6974493f5527f40c4d3491f9c2cecec30e612c`.
- Digests were observed from `docker image inspect` on the successful disposable GitHub Actions x86_64 runner in workflow #428 (artifact `15118612428`). They are pinned in Compose. Verify the same multi-architecture references on the eventual deployment architecture before production.
- SearXNG GHCR package additionally publishes platform digests: linux/amd64 `sha256:c9ea2372a7f1fb3fc01fda5bacfde4adc871621ad96d9cdec903b4cbe542fcf8`; linux/arm/v7 `sha256:120bb910506c624c329b2acf404404de3de3bdfcac617dccb5dd42307e724b26`; linux/arm64 `sha256:5f8fda7807e876332146d923263dc07b90ef83c216db641a5fdf24c45eb6800b`.
- Workflow #456 generated CycloneDX JSON SBOMs for all five digest-pinned images using checksum-verified Syft 1.57.2 and Grype 0.122.0 vulnerability reports. The scan found 3 Critical matches (2 in SearXNG, 1 in Valkey 9.2.0), plus High/Medium findings. The next workflow is configured to fail on any remaining Critical finding and retain reports even when it fails. Independent SBOM/license/signature review and legal/provider approval remain release gates.

Primary image/version sources:
- SearXNG GHCR package: https://github.com/searxng/searxng/pkgs/container/searxng
- Valkey 9.2 release: https://valkey.io/download/9.2/
- Valkey Docker tags: https://hub.docker.com/r/valkey/valkey/tags
## External search provider data use

The local SearXNG configuration is intentionally restricted to the Wikipedia engine. A query is sent to SearXNG only after explicit user opt-in. The Terms of Use allow reuse of text under applicable CC BY-SA/GFDL terms with attribution, but Wikimedia's API policies also apply and direct cloning via a web crawler is discouraged. Therefore this inventory does not approve a direct Wikipedia web crawl. Use an official dump/API route only after reviewing its applicable policies and recording the exact acquisition method.

Each additional SearXNG engine/provider requires a separate review of:

- provider terms and API/data-use policies;
- query forwarding, logging and retention behavior;
- licensing and redistribution rights for result snippets/media;
- rate limits, attribution and caching restrictions;
- whether source crawling/indexing is separately permitted (search-result access is not crawl permission).

## External search provider candidates reviewed

| Provider | Official policy finding | Decision |
|---|---|---|
| Mojeek | Website terms prohibit automated access unless authorised and expressly prohibit scraping without prior consent. API terms allow combining results, but prohibit indexing/storing results without a storage-rights plan and impose paid/plan terms. | DO NOT ENABLE through web scraping or use as a first-party index source. Revisit only with an accepted API plan and legal review. |
| Marginalia Search | Official API documentation offers a free non-commercial route by contacting the provider and a shared `public` key for experimentation; returned data is CC-BY-NC-SA 4.0. The shared public key is rate-limited and not a production credential. | CANDIDATE ONLY. Requires provider contact/key, attribution and confirmation that the private deployment remains non-commercial. Do not enable by default. |
| Brave Search | SearXNG documents a standard web-interface engine and a separate official API engine that requires an API key. | CANDIDATE ONLY. Prefer official API if owner authorizes the plan/cost; no paid key or service enabled. |

Primary policy sources reviewed 2026-11-26:
- Mojeek API terms: https://www.mojeek.com/about/legal/api-terms.html
- Mojeek website terms: https://www.mojeek.com/about/terms.html
- Marginalia API documentation: https://about.marginalia-search.com/article/api/
- Marginalia crawler information: https://about.marginalia-search.com/article/crawler/
- SearXNG Brave engine documentation: https://docs.searxng.org/dev/engines/online/brave.html

These findings are an engineering policy screen, not legal advice or a signed provider agreement. No new provider is activated. External provider coverage remains limited to the currently configured Wikipedia engine until approval and credentials/terms are resolved.
## Required release evidence

1. Record exact image digests and SBOM for all production images.
2. Confirm licenses for the exact versions and any modifications/distribution model.
3. Review SearXNG AGPL-3.0 obligations with counsel for the intended private/network service model.
4. Review every enabled external engine's current terms and privacy behavior.
5. Record the reviewer, review date, conclusion and evidence URI before release.

Sources:
- SearXNG license: https://github.com/searxng/searxng/blob/master/LICENSE
- OpenSearch license: https://github.com/opensearch-project/OpenSearch/blob/main/LICENSE.txt
- Apache Solr license: https://github.com/apache/solr/blob/main/LICENSE.txt
- Apache Tika license: https://github.com/apache/tika/blob/main/LICENSE.txt
- Valkey license: https://github.com/valkey-io/valkey/blob/unstable/LICENSE
- Playwright license: https://github.com/microsoft/playwright/blob/main/LICENSE
- Wikimedia Terms of Use: https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use/en
- Wikimedia API policies: https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use/en (API Terms section)

Inventory is not a legal opinion or approval. SE-016 remains open until the intended deployment/distribution model has been reviewed and accepted.
