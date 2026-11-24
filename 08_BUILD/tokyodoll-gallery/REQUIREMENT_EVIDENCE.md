# Requirement Evidence — TOKYODOLL-GALLERY-2026-11-24

| Requirement | Evidence | Status at implementation commit |
|---|---|---|
| R-001 page 38 fixture | tests/parser.test.js | PENDING EXECUTION |
| R-002 parse model/set and image pair | crawler/parser.js | PENDING EXECUTION |
| R-003 separate thumbnail/original | crawler/parser.js; src/main.jsx | PENDING EXECUTION |
| R-004 model and dependent set filters | src/main.jsx | PENDING BUILD/SMOKE |
| R-005 open original URL | src/main.jsx openOriginal | PENDING BROWSER TEST |
| R-006 source provenance | parser.js catalog record | PENDING EXECUTION |
| R-007 deduplication and audit | crawler/cli.js | PENDING EXECUTION |
| R-008 39-page crawl/checkpoint/resume | crawler/cli.js | NOT EXECUTED |
| R-009 metadata-only crawler | crawler/cli.js | CODE REVIEW PENDING |
| R-010 fail-closed on access controls | parser.js, cli.js | PENDING TEST |
| R-011 broken preview distinction | src/main.jsx, styles.css | PENDING BROWSER TEST |
| R-012 mobile and keyboard accessibility | src/main.jsx, styles.css | PENDING BROWSER TEST |
| R-013 source/rights notice | README.md, src/main.jsx | PENDING BROWSER TEST |
| R-014 no credentials committed | source tree review | PENDING SECRET SCAN |

CRITIC: NOT EXECUTED.
GUARDIAN: NOT EXECUTED.
Deployment: NOT CONFIGURED / NOT VERIFIED.
Overall release: BLOCKED until mandatory evidence is complete.
