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

## Resolution evidence (13 November 2026)
- The public family page was opened in a live browser session and both image elements were confirmed complete with non-zero natural dimensions: woning 300×301; family portrait 400×331.
- Both deployed image URLs returned HTTP 200 and content type image/jpeg.
- The live navigation opened the Birsak family section; the “Adres 346” chip updated the query and all 13 source links to “Lembangweg 346 Bandoeng”.
- Mobile scrape at 390×844 reported no visible layout overflow or broken elements.
- Site validation and Pages deployment both passed for commit 4ad2db0f81500ffa7af783e796ee2b7bc9565dc6, workflow run 43373797859.
- MASTER 1.5.0 executable ledger, config, host integration and repository tests passed for commit 96ce7d1e5a0ecb1d0d7b640d7a978ccee163652f, workflow run 43374211966.
- The website assets are reduced derivatives (300×301 and 400×331), not byte-identical copies of the 600×601 and 800×661 uploaded source files. This remains a known quality limitation and is not represented as original-resolution publication.
