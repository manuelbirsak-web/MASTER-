# MASTER Execution Continuity Contract

## Current runtime release policy

VALIDATION, CRITIC and GUARDIAN run as advisory reviews in the canonical
Python runtime. Their findings, missing evidence and reviewer errors are
reported without vetoing release. This rule supersedes older gate descriptions
below for these three stages. Release records delivery of an artifact.
Quality and verification claims require their own evidence. Execution errors,
missing build output and invalid provenance retain their technical meaning.


Status: MANDATORY · provider-independent · fail-closed

## Purpose
Prevent premature stopping, lost task context, repeated clarification requests, incomplete handoffs, and false completion claims during multi-step work.

## ORCHESTRATOR duties
1. Convert the request into a locked requirement register. Preserve every explicit requirement, constraint, requested deliverable, prior unfinished commitment, and acceptance criterion.
2. Split work into independent workstreams when possible. Assign each stream an owner/agent/tool route, dependencies, expected artifact, acceptance criteria, and verification method.
3. Execute all unblocked work autonomously. Do not ask the user to coordinate internal work, choose routine implementation details, or approve steps already authorized by the request.
4. Maintain a durable run ledger/checkpoint: task ID, current stage, requirement IDs, workstream state, last verified commit/artifact, pending actions, tool failures, retry count, and next deterministic action.
5. Resume from the last verified checkpoint after tool errors, truncation, interruption, or runtime handoff. Re-read authoritative state before retrying; never assume an unconfirmed write succeeded.
6. Continue until all requirements are RELEASED or a genuine external/authorization blocker is proven. A tool error is a recovery event, not a reason to end the task.
7. Suppress routine progress updates by default when the user requests uninterrupted work or completion-only reporting. Communicate only a necessary decision/blocker; otherwise continue silently.
8. Escalate only when the missing input/permission cannot be safely inferred and prevents all valid routes. Do not ask the user to repeat context already present in conversation, memory, files, or connected sources.

## Execution and recovery
- Treat every tool call as a state transition with explicit success/failure inspection.
- On failure: capture exact error, classify transient/contract/input/permission/unsupported, choose a bounded recovery route, retry only after checking current state, and record outcome.
- Use bounded retries with alternate supported methods. Do not loop blindly.
- Parallelize independent reads/research; serialize dependent writes and verify each resulting revision before the next write.
- Never claim a specialist, agent, CRITIC, GUARDIAN, test, browser action, deployment, or external control ran unless its execution evidence exists.
- Distinguish NOT_EXECUTED, NOT_TESTABLE, BLOCKED, FAIL, PASS, and NOT_APPLICABLE.

## Artifact integrity and deployment
For binary and generated artifacts, verify actual bytes, format signature/MIME, dimensions/page count where relevant, size, checksum, and identity against the supplied source. File names and paths alone are not proof of correct contents.
For websites/apps, verify at minimum:
- all required files exist in the deployed revision;
- source references resolve (HTTP success and correct content type);
- interactive controls work on the rendered site;
- desktop and mobile rendering are checked when responsive behavior matters;
- build/validation and deployment jobs pass for the exact commit SHA;
- deployed site is fetched after deployment and its content/version matches that SHA.
A successful commit or CI build alone is not proof of deployment correctness.

## Completion contract
No task may be described as complete until every mandatory requirement is mapped to evidence and acceptance status. A compact completion matrix must identify PASS / FAIL / NOT_TESTABLE / BLOCKED with evidence references.
If one mandatory requirement is unresolved, the overall task remains INCOMPLETE or BLOCKED. Partial progress must not be described as full delivery.

## Release and learning
VALIDATION checks the locked requirements independently. CRITIC searches for missed requirements, false claims, incorrect artifacts, and untested assumptions. GUARDIAN checks the complete evidence matrix and blocks release on any critical gap. Record material failures in 11_LEARNING/incidents with cause, impact, correction, regression prevention, and evidence. Learning is a proposal until approved through normal change control.
