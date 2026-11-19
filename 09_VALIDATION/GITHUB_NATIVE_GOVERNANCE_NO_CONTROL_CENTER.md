# GitHub-native governance workflow (no Control Center)

## Decision and scope

The separate Control Center is cancelled. This repository is private and is the authoritative workspace for internal governance, development tracking and unresolved research. No additional hosting, dashboard, database service or paid infrastructure is required.

The public Indisch Beeldarchief remains a static GitHub Pages site. It receives only reviewed, explicitly approved public material.

## System boundary

### Private MASTER repository
Store:
- work items and development status;
- source and document review queues;
- identity-resolution candidates and rejected matches;
- relationship hypotheses and conflicts;
- provenance and evidence assessments;
- internal audit notes, validation results and release decisions;
- private source copies or sensitive research notes where legally and operationally appropriate.

### Public archive repository
May contain:
- approved historical descriptions and conclusions;
- source citations and stable public locators;
- assets whose publication and reuse rights have been checked;
- explicit uncertainty statements that are appropriate for public scholarship;
- public methodology and correction notes.

Must not contain:
- internal work-item status or backlog;
- private review comments or audit notes;
- unpublished identity hypotheses or sensitive personal data;
- credentials, access tokens, private URLs or secrets;
- internal CRITIC/GUARDIAN deliberations.

## Work-item lifecycle

Use GitHub Issues in this private repository. Apply one workstream label and one state label to each issue.

Workstream labels:
- `work:development`
- `work:source-review`
- `work:evidence-review`
- `work:identity-resolution`
- `work:relationship-review`
- `work:conflict`
- `work:validation`
- `work:critic`
- `work:guardian`
- `work:release`

State labels:
- `state:open`
- `state:triaged`
- `state:in-progress`
- `state:blocked`
- `state:ready-for-review`
- `state:verified`

An issue may be closed only when its completion evidence is linked in the issue and the outcome/rationale is recorded. A closed issue without evidence is invalid and must be reopened.

## Evidence record contract

For each material claim or identity decision, retain:
- stable record identifier;
- exact source title and repository/institution;
- stable URL, archive identifier or file path;
- page/folio/image/frame locator where available;
- verbatim extract or precise description of the observed evidence;
- distinction between direct observation, source assertion, inference and hypothesis;
- assessment/status and rationale;
- dependencies between derivative or copied sources;
- counter-evidence and unresolved conflicts;
- reviewer and review date;
- change history.

Never treat search-result snippets, repeated derivative sources or an unverified caption as independent confirmation.

## Public projection gate

A private finding may be copied to the public archive only after:
1. source locator and provenance are recorded;
2. rights and personal-data checks are complete;
3. identity, date, place and event claims are assessed separately;
4. contradictions and source dependencies are documented;
5. a public wording is approved;
6. the public build and leak-prevention checks pass.

Public output must not expose internal statuses, comments, unresolved working hypotheses or private source material.

## Required validation before each release

- HTML, JavaScript and metadata validation;
- source-link and asset integrity checks;
- image/document rights and attribution checks;
- accessibility and browser checks;
- reproducible index/build checks;
- secret scanning and explicit private-data leak tests;
- comparison of public changes against approved projection records;
- rollback/recovery evidence.

## CRITIC and GUARDIAN

CRITIC must independently challenge evidence quality, completeness, alternative explanations, source dependency, rights and privacy. GUARDIAN must independently assess security, release readiness and policy compliance.

If these independent agents are unavailable, do not simulate or claim their execution. Record both gates as BLOCKED and do not label the release approved.

## Cost and operational constraints

- Zero recurring infrastructure cost.
- No Control Center, Replit, Vercel, Supabase or external hosted database.
- Use the existing private GitHub repository and existing public GitHub Pages repository.
- Do not assume GitHub plan features that have not been verified.
- Keep secrets out of source files and issue bodies.

## Current migration status

- Control Center implementation PR #20: closed, unmerged.
- Control Center/Evidence Intelligence specification PR #19: closed, unmerged. Its candidate content is retained in Git history for reference only.
- This document defines the replacement workflow; it does not itself certify that issue labels, templates, leak tests or independent review gates are already configured.
