# PRIVATE SEARCH — Container SBOM manifest

Status: GENERATED AND CHECKSUMMED · SECURITY/LEGAL REVIEW PENDING
Generated: 2026-11-26
Workflow: [#447](https://github.com/manuelbirsak-web/MASTER-/actions/runs/45824677696)
Artifact: `private-search-benchmark-smoke`, ID `15118839400`, SHA-256 `aab67964abbafe363efe8c06279f722da260631e955977776cc25f8f64e385f0` (expires 2026-12-10; subsequent workflow runs extend artifact retention to 90 days).

## Generator

- Syft `1.57.2` (Anchore), Apache-2.0; official archive checksum verified.
- Grype `0.122.0` (Anchore), Apache-2.0; official archive checksum verified. The CI workflow also downloads and records the vulnerability database status before scanning each SBOM.
- Official Linux AMD64 release archive SHA-256: `ad92bd3ec1b94a3df01d4d0aec199afa9c42b72e86da436ff5f837914d32706b`; CI verifies this checksum before executing the binary.
- Format: CycloneDX JSON, specification 1.7.
- SBOMs are generated from the locally pulled images addressed by exact tag plus immutable digest.

## Generated SBOMs

| Image | Immutable digest | Components | SBOM SHA-256 |
|---|---|---:|---|
| OpenSearch 3.10.1 | `sha256:02358b2be62b268a404a54581184d027ac0dfa8f875be15fe4c4fa3f8884f464` | 9,078 | `2899eb1d3ee3134c3acad9e981a21e226e479d0831cbb8df03a08e841d7f9049` |
| Solr 10.1.0 | `sha256:3b75fc84c3222052b16b8b08dcacaefc581d50d7d9b930b3107ead1952ae4cef` | 4,685 | `66d82cdc07ff1f6d12c3e394231cacb4fecef1dab8419fa3044d85199dae7d83` |
| Tika 4.2.0 | `sha256:0f0fbd7f053a2a9941b816ce6d6974493f5527f40c4d3491f9c2cecec30e612c` | 6,084 | `333b2fc531c5ad02f3d86ed4256dc1b7826e8faa477e286e67405697bc48ec78` |
| SearXNG 2026.11.23-a7163d091 | `sha256:a7fc607aa6723f5a8982105bcc5ffba4d1b9fc7c6922a31a88d6e4cba49ef12a` | 137 | `9e78514c7cef89039e9df553ba5872a44064a58289dca0a8b2e5ce77721717fd` |
| Valkey 9.2.0-alpine3.24 | `sha256:c8e2d17498838af5d91e12eb7c11220b3434a7b7131a333e3af52ad5e0b80882` | 716 | `632ee5c25eb2e673e9cbb687d5e99d67c9b4c0e63d57ced5882c1fe5036b94ce` |

## Interpretation and remaining checks

- The five CycloneDX files were validated as JSON and each contains package components.
- Component count is an inventory metric, not a vulnerability count or a quality score.
- Syft does not perform vulnerability assessment. Grype 0.122.0 was executed in workflow #456 using a valid database built 2026-11-26T06:22:34Z. It reported 3 Critical matches across SearXNG and Valkey 9.2.0, plus High/Medium findings; see `security-review-2026-11-26.md`.
- Review licenses, package provenance, known vulnerabilities, unsupported packages and transitive dependencies; record exceptions and remediation. Critical matches block the updated CI security gate.
- Verify the same digests and regenerate the SBOM on the actual deployment architecture before release.
- SBOM artifact retention must be at least the approved evidence-retention period; the current workflow is being changed from 14 to 90 days.
- No release approval is implied by SBOM generation.


## Security remediation follow-up — 2026-11-26

- Workflow #456 artifact 15120377492 contains the complete Grype JSON reports and database status. Artifact SHA-256: `49175e4880c5a6b18133d14b15b313803e39313056f6fd57d35939a7c7690a1e`.
- The baseline scan found 2 Critical matches in SearXNG (BusyBox 1.34.1 / CVE-2022-48174; Python 3.14.8 / CVE-2026-115557) and 1 Critical match in Valkey 9.2.0 (zlib 1.3.2-r1 / CVE-2026-4738).
- Valkey was updated to 9.2.1-alpine3.24 and pinned to index digest `sha256:3ad5a213cb1bc2fd4a113c89b6248a88655a6bf1dda69519d04e03cd3e3d2742`. This digest and package remediation must be verified by the next CI SBOM/Grype run; do not treat the version change alone as proof of remediation.
- The current SearXNG image remains blocked until the two Critical findings are fixed or resolved with documented, independently reviewable evidence.
- The workflow now fails on any Critical Grype match and uploads scan evidence even when the security gate fails.
- This manifest is historical for the original image set; the next successful scan must append new digests, SBOM checksums, component counts, database timestamp and severity counts rather than overwrite the baseline.
