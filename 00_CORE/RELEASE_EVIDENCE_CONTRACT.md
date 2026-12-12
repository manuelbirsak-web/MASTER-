# MASTER Release Evidence Contract

## Current runtime release policy

VALIDATION, CRITIC and GUARDIAN run as advisory reviews in the canonical
Python runtime. Their findings, missing evidence and reviewer errors are
reported without vetoing release. This rule supersedes older gate descriptions
below for these three stages. Release records delivery of an artifact.
Quality and verification claims require their own evidence. Execution errors,
missing build output and invalid provenance retain their technical meaning.


Every release must include a requirement-to-evidence matrix. Minimum fields:
- requirement_id and exact requirement
- mandatory/optional classification
- artifact or behavior under test
- test method and environment
- expected result and actual result
- status: PASS, FAIL, NOT_TESTABLE, BLOCKED, NOT_APPLICABLE
- evidence URI, commit SHA, checksum or run ID
- validator identity and timestamp

Binary artifact validation must inspect content bytes, not just path/name. For images, verify decode success, dimensions, content signature and perceptual/source identity. For web deployments, verify the exact deployed commit, HTTP response, referenced assets, browser-visible rendering, navigation and primary interactions on relevant viewports.

A commit is not a deployment. A green CI run is not a browser acceptance test. A URL returning 200 is not proof that every referenced asset or interaction works.

GUARDIAN must reject any completion claim that exceeds its evidence. Missing evidence for a mandatory criterion is NOT_TESTABLE and blocks release unless the locked specification explicitly waives that test.
