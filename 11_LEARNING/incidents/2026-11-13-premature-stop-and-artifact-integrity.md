# Incident: premature stopping and unverified binary artifacts

Date: 2026-11-13
Project: Indisch Beeldarchief
Severity: HIGH · process integrity

## Observed failure
A multi-step website request was interrupted by repeated user-visible progress/stop messages. A previous implementation claimed the family photographs had been published, but repository objects were only 7.4 KB each and their content was not validated against the user-supplied originals. The HTML referenced those paths, and CI/deployment success was incorrectly treated as sufficient evidence of image correctness.

## Root causes
1. No durable requirement register or task checkpoint across multiple tool calls.
2. Tool failures and output truncation were treated as task boundaries instead of recoverable events.
3. File names/paths were mistaken for proof of binary content identity.
4. No requirement-to-evidence matrix linked each deliverable to independent verification.
5. CI success and deployment success were conflated with end-to-end browser acceptance.
6. Routine status messages interrupted execution despite the user's completion-only preference.

## Required corrections
- Adopt EXECUTION_CONTINUITY_CONTRACT.md and RELEASE_EVIDENCE_CONTRACT.md as mandatory controls.
- Maintain explicit task/workstream state and resume from last verified checkpoint.
- Verify binary bytes, dimensions, checksums and source identity before committing.
- Verify live asset URLs and mobile/desktop browser behavior after deployment.
- Never mark a requirement PASS based only on a commit or CI.
- Suppress routine progress updates unless the user requests them or an unavoidable blocker exists.

## Regression prevention
Regression tests must enforce the execution-control configuration and contract presence. Future project releases must include evidence for the exact deployed SHA, assets and primary interactions.

## Evidence
- Site repository commit: 63c52330288d37a9c81cb7dd40698511fe7ee0c1
- Site workflow run: 43334716217 (validate and deploy jobs passed; does not establish image-byte identity)
- Live Firecrawl scrape: HTTP 200; HTML contains both family image references and Deep Search panel.
- The two original source files are available in the active task workspace as IMG_5108.jpeg (600×601) and IMG_5107.jpeg (800×661).
- This incident record does not assert that original image bytes were successfully committed.
