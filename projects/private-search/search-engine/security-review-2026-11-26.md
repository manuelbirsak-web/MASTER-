# PRIVATE SEARCH — Security review, 2026-11-26

Status: **CRITICAL FINDINGS OPEN — NOT RELEASED**

## Evidence examined

- GitHub Actions workflow #456, run ID `45825633018`, commit `2c6fc5d00df1fddf94ee689cd19fe433d4d0a3bd`.
- Artifact `private-search-benchmark-smoke`, ID `15120377492`, SHA-256 `49175e4880c5a6b18133d14b15b313803e39313056f6fd57d35939a7c7690a1e`.
- Grype 0.122.0; vulnerability database valid, built `2026-11-26T06:22:34Z`.
- Five digest-pinned runtime images scanned from CycloneDX 1.7 SBOMs.

## Scan summary (pre-remediation baseline)

| Image | Critical | High | Medium | Low | Total matches |
|---|---:|---:|---:|---:|---:|
| OpenSearch 3.10.1 | 0 | 8 | 9 | 0 | 17 |
| SearXNG 2026.11.23-a7163d091 | 2 | 1 | 9 | 5 | 18 |
| Solr 10.1.0 | 0 | 6 | 189 | 10 | 208 |
| Tika 4.2.0 | 0 | 2 | 146 | 7 | 155 |
| Valkey 9.2.0-alpine3.24 | 1 | 15 | 9 | 0 | 25 |

The scan is an inventory of matches, not proof that every finding is exploitable. Each finding requires package/image-level triage. The three Critical matches are release blockers until fixed or resolved by a documented, evidence-based security disposition.

## Critical findings

1. **SearXNG — CVE-2026-115557 (Python 3.14.8)**  
   Grype identifies Python 3.14.8 in `/usr/bin/python3.14` and `/usr/lib/libpython3.14.so.1.0`. The Python 3.14.10 release includes the fix. The current pinned SearXNG image has not yet been rebuilt or replaced with a verified fixed image. Keep SearXNG out of production until a patched digest is built, scanned and integration-tested.

2. **SearXNG — CVE-2022-48174 (BusyBox 1.34.1)**  
   Grype identifies `/usr/bin/busybox` version 1.34.1. No fixed version was returned in this scan. Do not suppress this match without verifying the exact binary, package origin, exploitability and an upstream/vendor remediation or documented compensating control.

3. **Valkey — CVE-2026-4738 (zlib 1.3.2-r1)**  
   Grype identifies Alpine zlib 1.3.2-r1 and reports fix version 1.4-r0. The local development Compose image has been advanced from Valkey 9.2.0 to 9.2.1-alpine3.24, pinned to the published multi-platform index digest `sha256:3ad5a213cb1bc2fd4a113c89b6248a88655a6bf1dda69519d04e03cd3e3d2742`. This is a remediation candidate only; the next CI SBOM/Grype run must verify that the vulnerable zlib package is absent.

## CI control change

The PRIVATE SEARCH workflow now:
- fails its Docker security job if any Critical Grype match remains;
- uploads the benchmark, SBOM and vulnerability reports with `if: always()`, so a failed security gate does not discard its evidence;
- scans the updated Valkey digest.

High findings remain subject to package-level review and remediation before production release. A green unit/integration job does not override the security gate.

## Remaining release gates

- Re-run the full workflow on the exact current branch head and inspect the new SBOM and Grype reports.
- Resolve both SearXNG Critical findings and re-scan the exact image digest.
- Triage all High findings; record false-positive or non-exploitable conclusions only with direct evidence.
- Rebuild/re-scan on the eventual deployment architecture.
- Complete independent license/provider/legal review.
- Complete source-policy review and a real approved-source crawl-to-index test only after source-specific terms, robots, operator contact and acquisition scope are evidenced.
- Apply and verify persistent network egress controls on the actual deployment host.
- Complete operational retention, backup/snapshot and takedown procedures.
- Execute the actual independent MASTER CRITIC and GUARDIAN gates.

**Decision: NO PRODUCTION RELEASE.** The build remains a validated engineering prototype; no production deployment, real-source crawl or paid service is authorized by this review.
