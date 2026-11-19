# Evidence Intelligence and Control Center — Acceptance Contract

**Status:** Candidate acceptance contract; no implementation or test result is implied.

## A. Evidence preservation
- [ ] Every ingested source and extracted evidence item has a stable ID and provenance.
- [ ] Rejected, superseded and conflicting evidence remains queryable with its reason and history.
- [ ] Source reliability and extraction correctness are separately represented.
- [ ] Identity and relationship assessments are separate from source assessment.
- [ ] Evidence dependencies are represented; derivative copies are not counted as independent corroboration.
- [ ] No raw 4/5 ratio is presented as calibrated 80% probability.

## B. Identity and relationship resolution
- [ ] Name variants can map to a candidate person without automatically merging identities.
- [ ] Competing identity candidates and contradictory attributes remain visible.
- [ ] Each relationship has its own evidence, status, rationale and provenance.
- [ ] Relationship traversal can show both direct and multi-hop document/person/event links.
- [ ] Candidate relationships are discoverable in the private queue and do not masquerade as facts.
- [ ] Relationship completeness audit identifies discovered but unprocessed edges.

## C. False outcome detection
- [ ] False-negative audit finds relevant items omitted from a claim or dossier.
- [ ] False-positive audit finds unsupported merges and claims.
- [ ] Conflict handling is scoped to the affected claim and does not invalidate unrelated source content.
- [ ] All findings are registered, deduplicated with canonical references, and auditable.

## D. Control Center
- [ ] Authentication is enforced server-side; a hidden URL or client-side password is rejected.
- [ ] Private data is absent from the public repository build, public Pages artifact, browser bundles and public APIs.
- [ ] Every register is filterable and every item links to its underlying evidence.
- [ ] Work-item closure requires completion evidence and revalidation.
- [ ] Status changes are append-only and include actor, timestamp and reason.
- [ ] NOT_EXECUTED, NOT_TESTABLE, BLOCKED, FAIL, PASS and NOT_APPLICABLE remain distinct.
- [ ] No dashboard KPI is shown as live unless calculated from persisted source records.

## E. Public projection
- [ ] Public claims are derived only from approved publication records.
- [ ] Public source links and original documents resolve correctly.
- [ ] Internal task states, reviewer notes and private hypotheses are absent from public output.
- [ ] Public content exposes relevant approved document relationships and supporting source navigation.

## F. Release gate
- [ ] Schema validation passes.
- [ ] Unit and integration tests pass.
- [ ] Adversarial false-positive/false-negative fixtures pass.
- [ ] Security and authorization tests pass.
- [ ] Browser and accessibility tests pass on desktop and mobile.
- [ ] Exact deployed revision and private access controls are verified.
- [ ] Independent CRITIC review passes.
- [ ] GUARDIAN verifies the complete requirement-to-evidence matrix and authorizes release.

Any unchecked mandatory criterion means NOT RELEASED. A successful commit, workflow run or HTTP 200 is not sufficient evidence of completion.
