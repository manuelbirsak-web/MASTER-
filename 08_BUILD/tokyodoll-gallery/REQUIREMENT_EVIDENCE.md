# Requirement Evidence — TOKYODOLL-GALLERY-2026-11-24

| Requirement | Evidence | Status |
|---|---|---|
| Thread page 38 parser fixture | tests/parser.test.js and local synthetic fixture | PARTIAL PASS |
| thumbnail/original pairing | same anchor href and child img src | PASS on synthetic fixture |
| model/set extraction | assertion for Beghe B / 030A | PASS on synthetic fixture |
| model and dependent set dropdowns | src/main.jsx | IMPLEMENTED; browser test pending |
| direct original link navigation | src/main.jsx | IMPLEMENTED; browser test pending |
| crawl pages 1–39; resume | crawler/cli.js | IMPLEMENTED; live crawl not run |
| deduplication/provenance | crawler/cli.js and parser.js | IMPLEMENTED; end-to-end pending |
| access-control fail-closed | parser.js and cli.js | PASS on synthetic status/challenge cases |
| responsive UI and empty state | src/styles.css and src/main.jsx | IMPLEMENTED; browser test pending |
| metadata-only / no image mirroring | crawler/cli.js | CODE REVIEW PENDING |
| no credentials committed | source review | NOT EXECUTED |

## Executed checks
- node --check crawler/parser.js: PASS
- node --check crawler/cli.js: PASS
- Node assertions against a synthetic fixture: PASS (two pairs, model, set, URL separation and challenge detection)

## Not executed
- npm install timed out in this execution environment.
- Full npm test suite: NOT EXECUTED.
- Vite production build: NOT EXECUTED.
- Live crawl of the 39 source pages: NOT EXECUTED.
- Browser/mobile/deployment tests: NOT EXECUTED.
- Independent CRITIC: NOT EXECUTED.
- GUARDIAN: NOT EXECUTED.

Overall status: BLOCKED — no release or deployment claim is made.
