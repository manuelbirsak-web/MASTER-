# Incident learning — PRIVATE SEARCH validation recovery

Date: 2026-11-26
Scope: `projects/private-search/search-engine`

## Incident 1 — Browser preview acceptance fixture

- Symptom: Playwright reported that the explicit image preview did not load exactly once.
- Cause: the mocked image response was an invalid four-byte JPEG, and the test asserted the request count before the network route had completed.
- Impact: browser acceptance was initially red; no production behavior was changed by the test failure.
- Correction: serve a valid minimal SVG fixture, await the exact image response, and await `HTMLImageElement.decode()` before asserting the completed preview.
- Regression prevention: browser test now asserts no request before consent, exactly one request after click, successful decode and no Referer on desktop and mobile.
- Evidence: workflow #269 and #304 browser acceptance passed.

## Incident 2 — Source-type CSV test fixture

- Symptom: approved source-type registry test returned an empty mapping.
- Cause: CSV test data contained escaped backslash-n characters instead of actual newline separators.
- Impact: one unit test failed; source-type production logic was not shown to be faulty.
- Correction: use actual CSV line separators in the test fixture.
- Regression prevention: the test now asserts approved source types are loaded and pending rows are excluded.
- Evidence: workflow #269 and #304 static-and-unit jobs passed.

## Incident 3 — Playwright runner environment

- Symptom: browser runtime setup was incompatible/slow on the default Ubuntu runner.
- Cause: the pinned Playwright version and runner OS/dependency installation path did not align.
- Impact: browser acceptance could not be relied upon until environment was stabilized.
- Correction: pin CI to Ubuntu 24.04 and install Chromium without unnecessary apt dependency installation.
- Regression prevention: browser acceptance remains a required CI job and runs on desktop and iPhone viewport.
- Evidence: workflow #269 and #304 browser acceptance passed.

## Process control

- Failed validations were not marked PASS; each failure triggered source re-read, correction and a fresh CI run.
- Temporary validation PRs were closed and not merged.
- No production crawl, source approval, host firewall installation, deployment or MASTER CRITIC/GUARDIAN execution is claimed.
- Release remains blocked while mandatory external and governance gates remain unresolved.

## Incident 4 — Snapshot-retention test clock fixture

- Symptom: the first CI run for the new snapshot-retention utility failed while importing the test module; 93 tests were discovered and one test module errored before executing.
- Cause: a class-level `@patch` decorator referenced `self.now`, but `self` does not exist until a test instance is created.
- Impact: the new snapshot-retention tests did not run; no snapshot API call or deletion occurred.
- Correction: use a deterministic fixed Unix timestamp in the decorator and retain the per-test millisecond timestamp in the fixture.
- Regression prevention: preview test asserts exactly one GET and no DELETE; apply test asserts only the expired matching snapshot is deleted; index scope, successful state, global-state exclusion and malformed metadata are covered.
- Evidence: workflow #402 static-and-unit job passed 97 tests, including the preview-only, explicit-apply, exact-index, global-state exclusion and malformed-metadata cases. The complete Docker integration job also passed.

