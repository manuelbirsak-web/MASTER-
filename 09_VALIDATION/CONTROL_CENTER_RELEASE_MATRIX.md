# Control Center Release Evidence Matrix

**Snapshot:** 2026-11-19  
**Candidate:** feature/private-control-center-app / PR #20  
**Release decision:** BLOCKED — NOT FOR PRODUCTION

| Gate | Evidence | State |
|---|---|---|
| App production compile, TypeScript and ESLint | GitHub Actions PR run 44517474304, app-build job | PASS on source tree at 973c8ee |
| Static security contract tests | Same run, six tests | PASS |
| PostgreSQL migrations apply | Same run, database-security job | PASS |
| RLS owner isolation | PostgreSQL integration test | PASS in isolated PostgreSQL test harness |
| Work-item closure constraints | PostgreSQL integration test | PASS |
| Audit append-only behavior | PostgreSQL integration test | PASS: authenticated role cannot write/forge events; trigger rejects updates even under database owner |
| Relationship evidence requirements | PostgreSQL integration test | PASS for rejection of empty evidence list |
| Conflict two-sided evidence requirements | PostgreSQL integration test | PASS for rejection of missing evidence on one side |
| Supabase live project provisioning | No project credentials/connection available | BLOCKED |
| Real owner authentication and callback | Not configured or tested against live Supabase | NOT EXECUTED |
| Private host, HTTPS and secret injection | No host provisioned | BLOCKED |
| Live RLS/adversarial cross-user tests | Only isolated PostgreSQL harness tested | NOT EXECUTED |
| Backup and restore | No live database | NOT EXECUTED |
| Existing archive data import and provenance reconciliation | No import executed | NOT STARTED |
| Public publication projection and leak test | Not implemented | NOT STARTED |
| Browser/mobile/accessibility tests | Not executed | NOT EXECUTED |
| Independent CRITIC agent review | No independent MASTER agent invocation available in this execution | NOT EXECUTED |
| Independent GUARDIAN release decision | No independent MASTER agent invocation available in this execution | NOT EXECUTED |

## Important qualification

The passing PostgreSQL job in run 44517474304 uses a disposable local PostgreSQL service with a minimal mock of Supabase Auth (auth.users and auth.uid()). It proves that the migrations execute and that the tested database constraints/policies behave as asserted in that harness. It does not prove correct configuration of a real Supabase project, its Auth settings, production grants, hosting, network controls, backups, or real-world authorization.

The application build and database harness passing are necessary engineering evidence, not a production approval. Do not merge/release as canonical until the live infrastructure and all remaining mandatory gates have evidence and independent CRITIC/GUARDIAN approval.
