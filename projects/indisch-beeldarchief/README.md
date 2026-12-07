# Indisch Beeldarchief — project recovery and completion register

**Project key:** IND-ARCHIEF  
**Status:** RECOVERY / BASELINE IN PROGRESS  
**Governance:** MASTER vNext 1.5 — mandatory  
**Canonical private tracker:** [MASTER issue #24](https://github.com/manuelbirsak-web/MASTER-/issues/24)  
**Last evidence refresh:** 2026-11-22  
**This document is private.** Do not copy it or its contents into the public archive.

## 1. Purpose and operating rule

Recover and complete the existing Indisch Beeldarchief / Indonesie project without restarting, duplicating systems, losing source material, or creating additional infrastructure.

The user's intended outcome is a reliable, visually coherent, accessible, mobile-friendly and useful public historical research website, supported by rigorous private research and evidence management. The project must preserve historical uncertainty, source provenance, original files and image-rights restrictions. The public site must prefer no result over a misleading result.

This register is the single private project index. All project work must be linked to issue #24 and decomposed into evidence-backed work items. A status change requires evidence. No item is complete because a draft, branch, successful build or generated candidate exists.

**Latest checkpoint (22-11-2026):** the 70-result CBG list is fully classified: 32 own applications have a directly checked original scan; 7 partner-only; 7 duplicate candidates; 1 external own code M12945 without scan; 1 secondary-only person; 22 OPEN. The ZIP contains 33 directly checked own application cards, including additional B13335 (Irene Olga Birsak, 10-10-1939 Semarang) outside the 70 result positions. Earlier B13335 transcription was corrected. All changes are checkpointed in `RUN_LEDGER.json`. The canonical MASTER vNext 1.5 runtime was inspected, but its host adapter was not callable from the current ChatGPT tool surface; runtime, independent CRITIC and GUARDIAN remain NOT_EXECUTED and release remains BLOCKED.

## 2. Governing architecture and decisions

### 2.1 Canonical authority

- MASTER vNext 1.5 in `manuelbirsak-web/MASTER-` is the canonical governance implementation.
- Mandatory pipeline: DISCOVER → SOURCE → EVIDENCE → RESOLUTION → SPECIFICATION → SKILL_SELECTION → ORCHESTRATION → EXECUTION → BUILD → VALIDATION → CRITIC → GUARDIAN → RELEASE → PROVENANCE → OBSERVABILITY → CONTROLLED_LEARNING.
- Apply `00_CORE/EXECUTION_CONTINUITY_CONTRACT.md` and `00_CORE/RELEASE_EVIDENCE_CONTRACT.md`.
- Use requirement IDs, dependency-aware workstreams, durable checkpoints, bounded recovery and exact-SHA evidence.
- Missing mandatory evidence is NOT_TESTABLE and blocks release. CRITIC and GUARDIAN may not be claimed unless their independent execution evidence exists.

### 2.2 Architecture decision: zero-cost GitHub-native private governance

MASTER issue #21 is the current governing project decision:

- The private MASTER repository is the sole private governance workspace.
- GitHub Issues and structured private repository records manage backlog, evidence, identity hypotheses, relationships, conflicts, audit notes, validation and release decisions.
- The public archive repository contains only approved public content.
- Public content must be generated through an explicit reviewed publication boundary.
- Do not provision a separate Control Center, Replit, Supabase, paid hosting, another database or a new dashboard.
- Zero recurring infrastructure cost is a hard constraint.
- Existing Vercel resources may be inventoried read-only, but are not the approved project architecture and must not be changed as part of recovery.
- Recorded deviation on 2026-11-19: `previewDeploymentsDisabled` was temporarily set to `true` during recovery, then restored to `false` to return to the previously observed configuration. This was outside the read-only rule and must not be repeated. No production domain, SSO or traffic settings were changed. The restoration caused five automatic preview deployments from older feature-branch commits; they have target `null` (not production) and remain SSO-protected. They were not deleted.

This decision supersedes earlier candidate plans to deploy a separate private Control Center, unless the user explicitly changes the governing decision through normal MASTER change control.

### 2.3 Repositories

| Role | Repository | Visibility | Verified purpose |
|---|---|---|---|
| Public archive | `manuelbirsak-web/nederlands-indie-fotoarchief` | Public | Static HTML/CSS/JavaScript archive on GitHub Pages |
| Governance and private research | `manuelbirsak-web/MASTER-` | Private | Canonical MASTER runtime, specifications, private project register and GitHub-native work tracking |

Do not create another repository for this project.

## 3. User requirements recovered so far

The following requirements are supported by the project README/METHODOLOGY and prior project context. They are initial requirements, not proof that every prior conversation has been exhaustively reconciled.

| ID | Requirement | Acceptance evidence | Status |
|---|---|---|---|
| IND-R001 | Preserve the existing project and all valuable work; do not restart or silently discard material. | Repository/branch/file inventory, source hashes, change-impact review. | IN_PROGRESS |
| IND-R002 | Public site is a useful research start point for historical imagery about Nederlands-Indië and the Indonesian archipelago, with particular attention to Java/Bandoeng, KNIL/military history, daily life and decolonisation. | Coverage matrix, tested navigation and content review. | BASELINED |
| IND-R003 | Default image period is 1800–1959; relevant undated images may remain when source context supports relevance. Never invent a date. | Automated date/metadata rules and sampled source review. | BASELINED |
| IND-R004 | Remove irrelevant, modern or incorrectly classified image results; wider queries alone are not success. Prefer no result over misleading results. | Per-tab relevance benchmark, false-positive/false-negative review and documented precision. | BLOCKED_BY_REVIEW |
| IND-R005 | Distinguish KNIL from generic military; assign KNIL only from explicit source evidence or recognized full-name variants. | Positive/negative classification tests and source-level audit. | BASELINED |
| IND-R006 | Use Bersiap only where the individual source description explicitly says Bersiap; do not infer it from date, location or generic violence. | Positive/negative classification tests. | BASELINED |
| IND-R007 | Preserve source hierarchy, provenance, source wording, uncertainty and original bytes; never silently merge people, dates, places, units or relationships. | Evidence register, source locators, append-only history and review evidence. | IN_PROGRESS |
| IND-R008 | Enforce image rights per digital image/source. CNE is not permission; metadata-only records must not display thumbnails. | Rights allowlist tests and deployed asset inspection. | BASELINED |
| IND-R009 | Public website must be checked for load speed, functionality, usability, completeness, accuracy, visual quality, accessibility and responsive behavior. | Exact-SHA CI, browser, WCAG, Lighthouse and manual acceptance records. | BLOCKED |
| IND-R010 | Keep private work, unresolved hypotheses, personal notes and internal audit states out of public HTML, JavaScript, metadata, assets and workflow artifacts. | Automated leak/projection tests and build-artifact inspection. | NOT_IMPLEMENTED |
| IND-R011 | Maintain private, traceable research for Birsak family records, including Atjih and Hubert Manuel Birsak. Investigate user-identified spelling variants Herbert/Bert without assuming identity; “Wilbert” is not an established alias and its origin remains to be evidenced. | Primary-source citations, separate identity hypotheses, counter-evidence and user-visible uncertainty. | IN_PROGRESS |
| IND-R012 | Keep source scans, passport applications, family images and archival documents intact; exact duplicates may be identified but not silently deleted. | File inventory, SHA-256 manifests, duplicate report and preservation checks. | IN_PROGRESS |
| IND-R013 | Do not publish a completion claim until all mandatory requirements have PASS/NOT_APPLICABLE evidence and independent CRITIC/GUARDIAN release evidence. | MASTER requirement-to-evidence matrix and release record. | NOT_STARTED |
| IND-R021 | Make the approved public Family Birsak story the first prominent tab, including the two supplied photos, numbered names, family tree, addresses, history and source-backed hypotheses; omit changelogs, prior mistakes and internal working notes. | First-visit E2E, 2 original images, 14 captioned people, source/uncertainty review and content approval. | IN_PROGRESS |
| IND-R022 | Photo-search scope is historical photography from 1800 through 1959. Undated photographs may appear only where source/context supports historical relevance. Never invent dates. Exclude modern imagery and non-photographic objects (e.g. maps, documents, logos, insignia, illustrations) from photo results unless explicitly separated and labelled as documentary material. | Date/context tests, negative fixtures for modern/non-photo items, and per-source manual relevance review. | IN_PROGRESS |
| IND-R023 | Treat Lembangweg 346, Bandoeng as an open research lead, not a proven Birsak residence. A prior conversation mentions a post item dated 11-06-1940, but the primary item and direct Birsak name/address link are not present in the current project source register. Do not state that the Birsak family lived there until primary evidence establishes the link. | Locate original 11-06-1940 item, verify exact address/name, provenance and source dependency; record counter-evidence. | NOT_VERIFIED |
| IND-R024 | Maintain a clear Birsak family factsheet/introduction and navigation linking the family photographs, family tree, addresses, source records and deep-search profiles, including Lembangweg 346 and spelling variants. | Public content audit against prior user instructions and source-backed link checks. | IN_PROGRESS |
| IND-R025 | Keep the tab menu vertical and easy to scan at the far left on desktop and vertical on mobile; revert other layout changes to the accepted page layout; no horizontal scrolling. Family Birsak is first, and Paspoortarchief Birsak must sit immediately before 15e Bataljon & Tjikoedapateuh. | E2E navigation-order, target-link, desktop/mobile overflow and visual acceptance checks. | IN_PROGRESS |
| IND-R026 | Publish the supplied sixteen-person family portrait itself, not only its caption. Preserve the uploaded original and use a rights/quality-appropriate display copy. | Public asset path verified, image renders, original SHA-256 preserved and E2E image assertion. | BLOCKED_BINARY_UPLOAD |
| IND-R027 | No public merge, production release, outgoing communication or external submission without the user's explicit prior approval. Present drafts for user review first; the user must be able to check completeness and errors. | PR remains draft; no merge/deployment; explicit approval recorded before release. | REQUIRED_APPROVAL |
| IND-R028 | Deep Search must cover all relevant research sources/tools (including the user's GitHub/Notion research context where accessible), provide downloadable new documents/photos, separate doubtful cases, and include other members of group photographs. Do not describe the current multi-source link portal as federated search. | Source coverage matrix, tested queries, downloadable source artifacts, separate uncertainty queue, and group-member coverage audit. | IN_PROGRESS |
| IND-R029 | Treat the user's family identification “Bert = Hubert Manuel Birsak” and “Atjih is grandmother” as user-confirmed family context. Preserve original CBG spellings such as “Hubert Maniel Birjak”; do not silently normalize them. Herbert/Bert are search variants only where evidence supports them; Wilbert is not an accepted alias without primary-source proof. | Separate user-confirmed family fact from source transcription and identity hypothesis; exact source citations and no unsupported birth/death claims. | IN_PROGRESS |

## 4. Verified technical baseline

### 4.1 Public archive repository

- Repository: `manuelbirsak-web/nederlands-indie-fotoarchief`
- Default branch: `main`
- Public URL: https://manuelbirsak-web.github.io/nederlands-indie-fotoarchief/
- Implementation: static HTML, CSS and vanilla JavaScript; GitHub Pages.
- Existing sources described by the repository:
  - Wikimedia Commons live API search.
  - Nationaal Archief metadata snapshot: 4,000 records as at 2026-11-13; CNE in the linked-data snapshot and therefore metadata-only in the public gallery.
  - Rijksmuseum snapshot: 229 photo objects as at 2026-11-13; 215 with explicit image-level Public Domain Mark 1.0 or CC0 1.0, 14 metadata-only.
  - KNIL armament metadata index: 136 source records / 107 unique descriptions; the categories are search aids, not independent visual identification.
  - Seven public content tabs.
  - KITLV, Utrechts Archief, NIMH, Wereldmuseum, Het Nieuwe Instituut, Europeana, Delpher and Atlas of Mutual Heritage are documented as external research entry points, not integrated data sources.
- The repository explicitly says this is a growing research start catalogue, not a complete national image inventory.
- Existing README and `METHODOLOGY.md` are authoritative project baselines for scope, source hierarchy, date handling, classification, rights and limitations.

### 4.2 Public archive pull request and failing checks

- PR #3: [Improve historical photo search yield and evidence-based categorization](https://github.com/manuelbirsak-web/nederlands-indie-fotoarchief/pull/3)
- State: OPEN / DRAFT; 20 commits.
- Base: `main` at `6c86363a39dbbe1ccf134546e10afb86ced8ee05`.
- Head: `feature/search-effect-and-classification` at `5a12ba15cf307e36972c493cca06db5e3b6a4e63`.
- Scope includes multi-cluster retrieval, deduplication, metadata normalization, evidence-based multi-label classification and a live per-tab benchmark.
- Human relevance review is explicitly required before this PR can support a full-goal release claim.

Latest inspected Actions runs for the PR head:
- Run `43572283001`, “Deploy static site to GitHub Pages”: FAILED at `Validate HTML structure and archive interface contracts`; Python compile, unit tests and JavaScript syntax were skipped; deploy and smoke jobs were skipped.
- Run `43572283006`, “Browser, accessibility and Lighthouse audit”: FAILED at responsive browser/WCAG checks and mobile Lighthouse. The live historical retrieval benchmark step was skipped.
- These results are release blockers. The exact failure logs and current head must be rechecked before fixing; do not assume the failure cause.

### 4.3 MASTER implementation candidates

- Issue #21: [Zero-cost GitHub-native governance decision](https://github.com/manuelbirsak-web/MASTER-/issues/21). This is the governing architecture decision.
- PR #22: [GitHub-native governance implementation](https://github.com/manuelbirsak-web/MASTER-/pull/22). OPEN / DRAFT, based on `main`. It adds the governance document and work-item issue template but does not yet implement automated leak scanning, public projection validation, configured labels or independent CRITIC/GUARDIAN execution.
- PR #20: [Private Control Center scaffold](https://github.com/manuelbirsak-web/MASTER-/pull/20). CLOSED, unmerged; historical candidate only.
- PR #23: [Evidence review workflows](https://github.com/manuelbirsak-web/MASTER-/pull/23). CLOSED / UNMERGED on 2026-11-19 as superseded by issue #21. It was based on `feature/private-control-center-app`, not `main`; its isolated CI passed on the tested code head but did not prove live Supabase/RLS, production hosting, browser/mobile acceptance, backup/restore or independent CRITIC/GUARDIAN. The branch is retained. Its evidence/relationship schema contracts and append-only provenance/dependency concepts are candidates for selective reuse in GitHub-native records; the hosted app/migrations are not the selected architecture.
- Do not merge #22 or #23 merely to clear the backlog. First inspect their complete diffs, branch ancestry, reusable code and implications. Preserve the history and classify the work.

### 4.4 Vercel read-only inventory

- A Vercel project named `nederlands-indie-fotoarchief` exists.
- Its reported state was `live: false`; its latest deployment had `readyState: READY` and target `production`.
- SSO protection was enabled for deployments except custom domains.
- This is not evidence that the public GitHub Pages site is down, nor that Vercel is required. The zero-cost GitHub-native decision governs. No Vercel settings, deployments, domains or protections were changed.

## 5. Uploaded source material — preservation inventory

### 5.1 Passport-application ZIP

File: `Paspoortaanvragen_COMPLEET_v5.zip`  
SHA-256: `8c12738cba96f0d51ef816e9032444b7343d9399d077c426a53bd08f9694b570`  
Compressed size observed in workspace: approximately 211 MB.  
Archive entries: 170; total uncompressed size: 228,125,952 bytes.

The ZIP contains 83 JPG, 71 PNG, 11 CSV, 4 TXT and 1 JPEG entries. Its included reports state:
- 70 original search-result positions; 49 later text rows repeat positions 22–70.
- A separate Victor Birsak request is not a passport application and is not counted among the 70.
- 80 screenshot/OCR items (73 IMG images plus seven named CBG detail-page screenshots).
- 75 scan files; 52 unique scan byte contents by SHA-256; 23 extra byte-identical copies retained.
- 48 unique registration codes in the screenshot/scan mapping.
- No scan file in this ZIP for B13309, B13339 and H13583; the report says the CBG pages state no scan is visible for privacy reasons.
- Three files have no reliable passport registration code: IMG_5037.jpg (family dossier DOSSNL064488), IMG_5043.PNG (Mynle Adeline Schryn; cropped detail page, code not visible), and IMG_7918.jpeg (unidentified historical form).
- Relationships copied from visible CBG detail pages are recorded in the report; spelling differences remain unnormalized.
- All 70 source rows have candidate screenshot matches in `KOPPELING_70_RESULTATEN_KANDIDATEN.csv`, but these are explicitly unconfirmed candidates.
- The included progress report explicitly says 70/70 person-to-registration mapping is NOT certified and that filename-to-scan mapping is not a manual content review of every scan.

Preservation rule: retain the original ZIP and all internal duplicate copies. Do not replace it with an extracted/normalized derivative. Any future manifest or corrected index must point back to the original archive path and checksum.

### 5.2 Prisoner-list PDF

File: `pdfcoffee.com_nederlandsche-krijgsgevangenen-pdf-pdf-free.pdf`  
SHA-256: `ead85146d4e4f9f22324702217baffe46164092ec075f625e5ad883330d0a138`  
Observed: 44 pages, approximately 9 MB.

A text extraction found on PDF page 18 the OCR line:
- “Birsak, Jacobus Marlnus” (OCR may misread the surname/given name)
- service number 57511
- rank “Soldaat”

This is a research lead only. The original PDF page image, archival provenance, exact spelling and the relation (if any) to Hubert Manuel Birsak must be independently checked. Do not conflate this entry with Hubert Manuel Birsak (born 09-05-1908), or with any other Birsak person, without primary-source evidence. The PDF was obtained from a third-party PDFCoffee-named source; publication rights and original source provenance are unverified. Do not republish the PDF.

### 5.3 Loose image uploads

Additional image files are present in the current project workspace, including scans/images named:
- `NL-HaNA_2.13.108_13_0030.jpeg`
- `NL-HaNA_2.13.108_13_0031.jpeg`
- `IMG_4160.png`, `IMG_4161.png`
- `IMG_5107.jpeg`, `IMG_5108.jpeg`, `IMG_5110.jpeg`
- `IMG_7918.jpeg`, `IMG_7919.jpeg`, `IMG_7922.jpeg`, `IMG_7923.jpeg`
- Additional project attachment `1C4B7FA6-A835-46AE-93A2-6DF6094C8A26.png`

These files have not yet been individually content-reviewed or mapped to archival records in this recovery pass. Keep original bytes and filenames; no automatic person assignment or public upload.

## 6. Workstream register

Statuses: NOT_STARTED / IN_PROGRESS / BLOCKED / PASS / NOT_APPLICABLE. “PASS” requires evidence and reviewer.

| ID | Workstream | Dependencies | Deliverable / acceptance |
|---|---|---|---|
| IND-WS01 | Complete project/chat requirements reconciliation | User project history, README, METHODOLOGY, existing issues | Consolidated requirement register with source and decision provenance; unresolved conflicts surfaced, not guessed. |
| IND-WS02 | Repository, branch, PR and workflow recovery | GitHub read access | Every active and historical candidate classified; ancestry and diff reviewed; no silent deletion. |
| IND-WS03 | Diagnose public archive CI failures | IND-WS02 | Root cause for run 43572283001 and 43572283006 tied to exact SHA; fixes and rerun evidence. |
| IND-WS04 | Search relevance and classification acceptance | PR #3, source benchmark, manual review | Human-reviewed precision/relevance per tab; false-positive and false-negative examples; classification regression tests. |
| IND-WS05 | Historical source and rights coverage | README, METHODOLOGY, institution records | Source-level coverage and rights matrix; metadata-only boundaries preserved; no claim of collection completeness. |
| IND-WS06 | Passport-application evidence resolution | ZIP inventory, CBG pages/scans | 70 source positions reconciled; candidate links confirmed/rejected with rationale; 3 no-scan cases and 3 unregistered files tracked; originals preserved. |
| IND-WS07 | Birsak identity and relationship research | Family uploads, CBG scans, KNIL/interment/transport records, PDF lead | Separate person entities and evidence; primary-source verification; no unsupported merge; Atjih context preserved. |
| IND-WS08 | Public/private publication boundary | Issue #21, PR #22, archive build workflow | GitHub-native private register; approved public projection; automated leak prevention and build artifact scan. |
| IND-WS09 | Website UX, responsive, accessibility, performance and visual acceptance | IND-WS03/04 | Exact-SHA tests across desktop/mobile; WCAG and Lighthouse; human usability and visual review; no critical defects. |
| IND-WS10 | Final release evidence, CRITIC and GUARDIAN | All mandatory workstreams | Requirement-to-evidence matrix; independent CRITIC and GUARDIAN evidence; deployment verification and provenance. |

## 7. Dependency order and release gates

1. **Recovery first:** complete IND-WS01 and IND-WS02. Preserve all branches, PRs and files.
2. **Restore a green baseline:** IND-WS03. Do not add new functionality while required mainline validation is broken.
3. **Prove data quality:** IND-WS04, IND-WS05, IND-WS06 and IND-WS07. Keep historical research private until approved.
4. **Enforce the publication boundary:** IND-WS08. The public site receives only reviewed/approved material.
5. **Complete product acceptance:** IND-WS09. Include functionality, content completeness, historical accuracy, usability, responsive behavior, accessibility, performance and visual consistency.
6. **Release:** IND-WS10, only after every mandatory requirement is PASS or explicitly NOT_APPLICABLE and all required independent governance evidence exists.

No Vercel/Supabase/Control Center setup is part of this path under the current zero-cost decision.

## 8. Immediate next actions

- [ ] Read and reconcile all relevant project conversation context and user decisions; mark coverage gaps.
- [ ] Inventory all branches and full diffs for archive PR #3 and MASTER PRs #20, #22, #23.
- [ ] Read current workflow logs for the two failed archive Actions runs and reproduce the first failing checks against the exact head SHA.
- [ ] Check current default-branch commit and workflow state again before any write.
- [ ] Review the PR #22 issue-template implementation against issue #21 and MASTER vNext 1.5 contracts.
- [ ] Record a decision matrix for #20/#22/#23; do not merge or close any branch until reusable value and ancestry are understood.
- [ ] Build a file-level evidence manifest for the uploaded ZIP, PDF and loose images; do not publish them.
- [ ] Continue through the workstream dependencies and maintain a resumable checkpoint.

## 9. Explicit non-claims and current blockers

- The entire project conversation history has not yet been exhaustively converted into requirements. This is an initial evidence-backed baseline.
- The full source-to-person mapping of the 70 passport-application results is not certified.
- The PDFCoffee-named PDF's provenance and reuse rights are not verified.
- The PDF page-18 Birsak OCR lead is not an identity match.
- The current public archive PR #3 is not approved; its latest inspected CI/browser checks failed and the relevance benchmark was skipped.
- The private GitHub-native governance path is not fully implemented; PR #22 is draft and has missing gates.
- The private Control Center candidate is not production-ready and is not the selected architecture.
- No current CRITIC or GUARDIAN review has been executed for this recovery.
- No production release, deployment or end-to-end acceptance is claimed.

## 10. Change control

Update this file only from evidence-backed repository, source, test or user-decision changes. Preserve prior decisions and explain supersession explicitly. Every substantial work item must have a linked GitHub Issue, dependency, exact acceptance criteria, and evidence references. Never mark work complete from a plan, branch name, successful isolated CI or unverified assertion alone.


## 11. CI failure diagnosis — exact evidence recovered

The failure logs for the two public archive workflows were opened and inspected, not merely inferred from their red status.

### 11.1 HTML/interface validator

Run `43572283001`, job `validate`, failed at the first validation step with:

```text
FAIL: KNIL-toelating moet op de expliciete classificatie-uitkomst vertrouwen
```

The Python compilation, unit tests and JavaScript syntax checks did not run because the first step failed. Deploy and smoke jobs were skipped.

**Interpretation:** the current site validator's expected contract and the PR #3 branch's KNIL-admission implementation are inconsistent. The correct repair is not to weaken the test. Inspect the exact validator assertion and classification result, then make the site admission path depend on the explicit evidence-based classification output. Preserve the rule that generic soldier/date/place terms do not create a KNIL label.

### 11.2 Browser taxonomy regression

Run `43572283006`, job `browser-audit`, failed at `scripts/e2e_site.cjs:247` with these examples:

- “Een Nederlandse soldaat in Batavia, 1948” unexpectedly received `knil`.
- “Straatbeeld in Bandoeng, 1946” unexpectedly received `knil`.
- “Bersiap in Batavia, 1946” unexpectedly received `knil`.
- “Dagelijks leven op een pasar met batik en gamelan in Java” missed required `daily` and unexpectedly received `knil` and `bersiap`.

The returned labels also included broad unrelated labels for these simple test strings. This is a material false-positive taxonomy problem, not just a flaky browser test. The tests must remain strict; classification rules need narrowing and positive/negative fixtures.

### 11.3 Lighthouse

The same browser job produced:
- Performance: 84/100 (gate 70) — PASS.
- Accessibility: 100/100 (gate 90) — PASS.
- SEO: 100/100 (gate 90) — PASS.
- Best Practices: 77/100 (gate 90) — FAIL.

Lighthouse also logged an in-flight Wikimedia Commons API request and a page-load timeout warning. This indicates the live API request can remain pending during the audit and may affect deterministic browser/performance behavior. The actual Best Practices audit details still need extraction from the uploaded Lighthouse JSON artifact; the score alone is insufficient to select a fix.

The search-effect benchmark step was skipped because the browser taxonomy test failed. No benchmark artifact was produced. Do not treat this as a completed relevance benchmark.

### 11.4 Corrective sequence

1. Read the exact validator and taxonomy implementation at the tested PR #3 head.
2. Identify the shared classifier/admission functions responsible for the unexpected labels.
3. Add/retain negative fixtures for generic soldier, street scene, Bersiap and daily-life descriptions.
4. Ensure KNIL and Bersiap admission uses individual-record evidence and not broad context/date/place matches.
5. Make live API behavior deterministic in E2E/Lighthouse tests without weakening production source coverage.
6. Extract the Lighthouse JSON artifact and identify the exact Best Practices audit failures.
7. Rerun the complete workflow on a new exact commit SHA; then manually review the live per-tab benchmark before any merge/release decision.

These are diagnosed failure categories, not completed fixes. No production source code has been changed in this recovery pass.


### 11.5 Static validator defect and classifier contract conflict

Inspection of the PR #3 head source identifies a separate validator defect:
- `index.html` contains the correct explicit equality expression `classification.topics.some(tag=>tag==='knil'||tag==='military')`.
- `scripts/validate_site.py` searches for the malformed literal `classification.topics.some(tag=>'knil'||tag==='military')` (the first comparison is missing `===`). This causes the HTML/interface validator to reject the correct expression before tests run.

The validator should be corrected to test the intended behavior or exact valid expression. Do not alter working admission code just to satisfy the malformed string assertion.

There is also a taxonomy design issue to review: the `ARCHIVE_TOPICS.knil` vocabulary includes generic military terms such as `marechaussee`, `veldpolitie`, `garnizoen`, `kazerne`, `bivak`, `patrouille`, `infanterie`, `artillerie` and `cavalerie`. Those terms may support a broader military label, but they do not independently prove KNIL affiliation. The vocabulary must be separated so that explicit KNIL identification remains narrow and generic military evidence does not create a KNIL label. The E2E failure confirms false-positive labels for the current tested examples; the exact runtime mechanism still requires reproduction before coding a fix.

### 11.6 Lighthouse artifact detail

The downloaded Lighthouse JSON artifact (artifact `14105096446`, run `43572283006`) was inspected:
- Best Practices failed because two third-party cookies were detected on a Wikimedia thumbnail request (`NetworkProbeLimit` and `WMF-Uniq`); the DevTools Issues panel recorded a Cookie issue for that request.
- Total transferred payload was approximately 28.8 MiB across 30 requests. Images accounted for approximately 26.6 MB across 13 requests; 25 requests were third-party.
- Performance was 84/100, with Total Blocking Time 640 ms and main-thread work about 2.9 s.
- A Wikimedia Commons API request remained in flight during Lighthouse navigation and caused a page-load timeout warning.

These measurements are from the historical run on 2026-11-14 and its tested merge commit, not a current production measurement. The corrective strategy should preserve the live Commons experience while avoiding unnecessary image payloads, reducing main-thread work, making automated tests deterministic, and documenting any unavoidable third-party cookie limitation. Do not lower the Lighthouse gate or claim the old score reflects the current site.


### 11.7 Confirmed root cause of the taxonomy false positives

The PR #3 inline JavaScript normalizer was extracted and reproduced in a local Node.js test using the exact escaping present in the branch source.

Observed behavior:
- `normalizeArchiveText('Een Nederlandse soldaat in Batavia, 1948')` returned an empty string.
- Because the classifier then evaluates `normalized.includes(normalizeArchiveText(term))`, every term normalizes to an empty string and every empty string is contained in the empty normalized source. The classifier therefore assigns almost every place/topic label to every record.
- This reproduces the E2E failure pattern: unrelated place and topic labels, including KNIL and Bersiap, appear on generic examples.

**Root cause confirmed:** the Unicode-normalization regular expressions in `normalizeArchiveText` are double-escaped in the actual JavaScript regex literals. The Unicode combining-mark removal and Unicode letter/number character-class patterns must use correct JavaScript regex escapes. This is a functional data-classification defect and explains the broad false positives.

Required repair:
1. Correct the regex escaping in the shared browser classifier.
2. Add direct unit tests for normalization output (including Dutch diacritics and punctuation) and ensure normalized terms are never empty.
3. Add regression tests for all five E2E examples and assert exact expected labels, not only presence/absence.
4. Narrow the KNIL topic vocabulary so generic military terms remain `military` evidence and do not become KNIL evidence.
5. Fix the separate malformed static-validator string assertion.
6. Rerun Python tests, JavaScript syntax, full browser/WCAG checks, Lighthouse and live-source benchmark on the exact repaired SHA.

The reproduction confirms the normalizer defect; no source fix has yet been committed.


## 12. MASTER Orchestrator route and execution checkpoint

This project route is structured against `06_ORCHESTRATOR/ROUTING_CONTRACT.md` and the mandatory execution-continuity/release-evidence contracts.

- **task_id:** `IND-ARCHIEF-RECOVERY-2026-11-19-001`
- **objective:** recover, consolidate and complete the existing public archive and private research governance without restarting, losing evidence or adding recurring infrastructure costs.
- **constraints:** preserve all work and source bytes; use the two existing repositories; follow issue #21; maintain public/private separation; no unauthorized merge, deployment, deletion or infrastructure change.
- **required evidence:** complete project requirement reconciliation, repository/branch/PR/workflow inventory, source checksums/provenance, exact-SHA tests, human relevance review, public/private leak evidence, independent CRITIC and GUARDIAN.
- **unresolved questions:** exhaustive chat reconciliation; 70 passport result mapping; original source verification of PDF page-18 Birsak entry; final acceptance details from all prior project conversations.
- **selected skills/routes:** GitHub repository/PR/Actions inspection; Vercel read-only inventory; Files/container/Python source inventory; historical evidence and identity-resolution review; web application/CI failure analysis.
- **required tools:** existing GitHub connector, Vercel connector read-only, Project Files and container/Python. No new hosting/database/dashboard is required.
- **validation plan:** MASTER repository CI; public site static/unit/JS checks; browser/WCAG; mobile Lighthouse; live retrieval benchmark with human review; exact deployment/asset checks; independent CRITIC and GUARDIAN.
- **release conditions:** all mandatory IND-R requirements evidenced; all required workflows pass on exact release SHA; human relevance review complete; public/private leak checks pass; critical source conflicts resolved or excluded from publication; CRITIC PASS; GUARDIAN RELEASE; exact deployed revision and browser behavior verified.

### Execution honesty / capability boundary

The MASTER ORCHESTRATOR, CRITIC and GUARDIAN are mandatory in the canonical contract. In this ChatGPT execution, I inspected the canonical contracts and constructed this structured route, used the connected GitHub/Vercel tools, and recorded evidence. **I did not invoke the MASTER runtime or a separate ORCHESTRATOR agent, and I did not execute independent CRITIC or GUARDIAN agents.** The MASTER Validation and MASTER Copilot Gate GitHub Actions passing on this documentation branch validate repository/documentation gates only; they do not prove an ORCHESTRATOR run or release approval. These missing independent executions remain BLOCKED and must not be simulated or claimed.

The durable machine-readable checkpoint is `projects/indisch-beeldarchief/RUN_LEDGER.json`. It records the task ID, route, requirement/workstream states, exact commits/run IDs, tool failure/recovery, and next deterministic action. Update it after each material state transition and re-read the authoritative GitHub state before resuming.



## 13. Recovery updates — branch and issue consolidation (2026-11-19)

### 13.1 Existing branch inventory

Public archive repository:
- `main`: current baseline.
- `feature/search-effect-and-classification`: active PR #3; source and test corrections are being made here.
- `feature/historical-military-search-terms`: historical branch for merged PR #2; retain for traceability.
- `fix/gallery-navigation-persistence`: historical branch for merged PR #1; retain for traceability.

Private MASTER repository:
- `main`: canonical MASTER vNext 1.5.
- `feature/github-native-governance-no-control-center`: PR #22; selected GitHub-native governance implementation candidate.
- `feature/evidence-intelligence-control-center`: historical, closed/unmerged PR #19 specification candidate.
- `feature/private-control-center-app`: historical, closed/unmerged PR #20 scaffold and base of PR #23.
- `feature/evidence-review-workflows`: PR #23, stacked on the private Control Center branch; not the selected architecture under issue #21.
- `recovery/indisch-beeldarchief-baseline`: current private recovery register / PR #25.
- Other MASTER vNext, Copilot and host-integration branches are retained historical governance work. `feature/crypto-trader-paper-v1` is a separate project and is outside this archive recovery scope.

No branch was deleted or force-updated.

### 13.2 Superseded public issue

Public archive issue #4 (“Implement private MASTER Control Center and evidence relationship layer”) was closed on 2026-11-19 with state reason `not_planned` and an explanatory comment. It is superseded by the later zero-cost GitHub-native decision in private MASTER issue #21. Its substantive requirements (evidence provenance, identity/relationship/conflict review, source dependencies, public projection and leak prevention) remain active in this private recovery register. Closing issue #4 does not mean those requirements are complete.

### 13.3 Public archive source corrections committed to PR #3

The following source changes are now committed on `feature/search-effect-and-classification`:
- Corrected the double-escaped Unicode regexes in `normalizeArchiveText`.
- Added token-boundary matching and protection against empty normalized terms.
- Narrowed the KNIL topic vocabulary to explicit KNIL/full-name evidence; generic military terms remain in the broader military topic.
- Explicitly map a source-described Bersiap item to the Bersiap and broader decolonization topics.
- Added a `daily` taxonomy and Dutch street-scene compound terms.
- Corrected both malformed KNIL source-contract assertions in `scripts/validate_site.py`.
- Strengthened browser regression fixtures to assert exact place/topic labels and normalization output.
- Expanded the Rijksmuseum cultural vocabulary to recognize batik, gamelan, wajang/wayang, adat, sarong and pasar malam.

Local reproduction:
- Node.js test of the corrected normalizer and five exact taxonomy fixtures passed.
- Python regex check for the Rijksmuseum culture/society fixture passed.

Automated workflow status:
- Run `44617915053` on intermediate head `32892177e35d214c2bd74829577b6315e4a3f266`: static validator passed; Python unit tests failed at `test_culture_and_daily_life_terms_are_classified` because the culture vocabulary omitted batik/gamelan/wajang. This failure was corrected in commit `63b000eb607696359f28efb189641abcfa3eeb35`.
- A further exact-taxonomy Node reproduction exposed that `Straatbeeld` needs an explicit street-scene compound term; corrected in commit `bff6ebc283a7d4c0fdbfd1de960a8332e20f77f9`.
- Latest PR #3 head at this checkpoint: `bff6ebc283a7d4c0fdbfd1de960a8332e20f77f9`.
- Static Pages workflow run `44618284063` on exact head `bff6ebc283a7d4c0fdbfd1de960a8332e20f77f9` completed successfully. This confirms the static validator, Python compile, unit tests and JavaScript syntax checks passed; the Pages deployment/smoke jobs were skipped because this was a pull-request event.
- Browser audit run `44618283667` is pending on the same exact head `bff6ebc283a7d4c0fdbfd1de960a8332e20f77f9`. Responsive browser, WCAG, live search benchmark and Lighthouse acceptance are therefore not yet validated.
- Earlier browser audit run `44617914072` targeted the preceding head `32892177e35d214c2bd74829577b6315e4a3f266`; it cannot validate the latest `Straatbeeld` fix. Its log retrieval returned a transient 404 while the job was in progress. Re-read run status/logs before retrying.

### 13.4 Vercel preview side effect

The existing GitHub/Vercel app integration automatically returned a successful “Vercel Preview Comments” check and a preview URL for PR #3 branch commits. This is an automatic preview side effect; no manual Vercel deployment command or settings change was made. The preview is not proof of production release. The Vercel project previously reported `live: false` and SSO protection enabled. The inherited automatic preview integration is an unresolved deviation from the GitHub-native/no-Vercel project decision and must be reconciled before final release. Do not change or disconnect it without a controlled impact review.



## 14. Earlier project vision recovered from prior conversations

A further project-history retrieval on 2026-11-19 surfaced the following user-originated requirements and preferences from the 2026-11-12 project conversation. These must be reconciled with the live implementation and carried forward; they are not optional merely because they were not all present in the repository README.

### 14.1 Explicit user requirements

| ID | User-originated requirement | Current evidence / gap |
|---|---|---|
| IND-R014 | Build a public archive to discover the broadest possible set of photographs relating to all Nederlands-Indië, not just a narrow family collection. | Current sources are bounded snapshots/live APIs; coverage is not exhaustive. Build a source coverage matrix and disclose gaps. |
| IND-R015 | Provide a distinct Java section. | Existing Java tab and place facets are present; full city coverage and query relevance still require tests. |
| IND-R016 | Give Bandoeng/Bandung additional depth and prominence. | Existing Bandoeng tab and historical place/theme queries exist; validate all requested subtopics and relevance. |
| IND-R017 | Test performance, functionality, usability, completeness, accuracy and visual quality before delivery. | Historical Actions show Best Practices 77/100 and taxonomy failures; full acceptance remains open. |
| IND-R018 | Prefer a neutral public URL without the owner's personal GitHub username. | Current URL contains `manuelbirsak-web`. This is an unresolved requirement/architecture conflict with the zero-recurring-cost GitHub-native decision. Do not silently drop it or register a domain; evaluate whether a neutral GitHub organization Pages namespace can meet it without paid services or a new code repository. |
| IND-R019 | Use available plugins/integrations where they materially improve execution. | GitHub connector used for repository/PR/Actions work; Vercel connector used read-only to inspect inherited project state. Do not add unrelated services. |
| IND-R020 | Suppress routine interim progress updates and continue working until the requested outcome is ready, unless a genuine blocker requires user input. | Apply execution-continuity contract; maintain checkpoints instead of repeatedly asking the user to coordinate. |

### 14.2 Earlier proposed release scope — approval not yet established

A prior assistant proposed a Release 1.0 feature set including city tabs for Bandoeng, Batavia, Buitenzorg, Semarang, Soerabaja, Djokja, Malang and other Java locations; Bandoeng themes such as Bragaweg, Dago, alun-alun, Technische Hoogeschool, station and 1946; KNIL/military/Bersiap/independence/society topics; search, filters, pagination and favorites; source metadata and research links.

Treat this as a candidate specification, not as an explicit user-approved requirement until the original user turn/approval is verified. The Java and Bandoeng scope is supported by the user's explicit earlier request and is mandatory; the full list of city/topic facets and especially favorites require confirmation from the original conversation before they are locked as must-have acceptance criteria.

### 14.3 Neutral URL versus zero recurring cost

This is a real unresolved requirement conflict:
- User preference: neutral URL without a personal username.
- Current governing technical decision: zero recurring cost and existing GitHub-native architecture.
- Current Pages URL includes the personal username.

The recovery workstream must evaluate a neutral GitHub organization Pages namespace or another no-recurring-cost route before considering any paid domain or host. No organization transfer, domain purchase, repository rename or DNS change is authorized until impact and feasibility are documented. The requirement remains OPEN, not waived.



## 15. Consolidation decision matrix

| Item | Classification | Action / reason |
|---|---|---|
| Public archive PR #1 | RETAINED HISTORICAL / MERGED | Already merged; its navigation/filter persistence changes are part of the current mainline history. |
| Public archive PR #2 | RETAINED HISTORICAL / MERGED | Already merged; historical military search vocabulary remains in the baseline. |
| Public archive PR #3 | ACTIVE COMPLETION CANDIDATE | Keep open/draft; current taxonomy and validator fixes are being tested. No merge until browser/WCAG/Lighthouse, benchmark and human relevance review pass. |
| Public archive issue #4 | SUPERSEDED / CLOSED | Closed with explanation because the separate Control Center proposal was superseded by MASTER issue #21; its requirements remain active privately. |
| MASTER PR #19 | RETAINED HISTORICAL / CLOSED UNMERGED | Candidate evidence-engine spec and JSON schemas are preserved in Git history. Do not merge wholesale; selectively review schemas for GitHub-native registers. |
| MASTER PR #20 | RETAINED HISTORICAL / CLOSED UNMERGED | Candidate hosted Control Center scaffold. No production use; preserve branch/history. |
| MASTER PR #22 | ACTIVE IMPLEMENTATION CANDIDATE | Keep open/draft. It implements the GitHub-native no-Control-Center direction, but labels, leak scanning, public projection checks and independent review gates remain incomplete. |
| MASTER PR #23 | SUPERSEDED / CLOSED UNMERGED | Closed under issue #21. Preserve branch/history; selectively reuse evidence/data-integrity requirements after review. |
| MASTER PR #25 | ACTIVE RECOVERY BASELINE | Keep draft until requirement reconciliation, route, checkpoint and inventory receive independent review. |
| MASTER PR #18 crypto-trader branch | OUT OF SCOPE | Separate project; do not mix with Indonesie/Indisch Beeldarchief. |

### Selective reuse from candidate evidence specifications

PR #19 and PR #23 contain useful, already-written data contracts. The most valuable reusable concepts are:
- stable IDs for sources, documents, excerpts, people, places, events, claims, hypotheses, relationships and audit findings;
- separate source, extraction, identity, relationship and claim assessments;
- source dependency groups to prevent copied/transcribed/derivative records being counted as independent corroboration;
- explicit supporting and contradicting evidence for relationships and conflicts;
- append-only history and evidence-preserving rejection/supersession;
- false-positive, false-negative, dependency and relationship-completeness audits;
- explicit publication eligibility and public projection controls.

These are candidate contracts, not yet canonical project data. The next implementation should selectively adopt them as private JSON/Markdown schemas or issue templates in the existing MASTER repository, without reviving the hosted Control Center or introducing a new database.



## 16. Latest browser gate and Vercel preview containment (2026-11-19)

### 16.1 Browser audit failure on head bff6ebc

Run `44618283667` completed FAILED on exact PR #3 head `bff6ebc283a7d4c0fdbfd1de960a8332e20f77f9`.

- E2E/browser step failed with a 20-second timeout in `waitForLoadedGallery` after a tab switch at `scripts/e2e_site.cjs:258`.
- This run did not report a taxonomy assertion failure. The exact tab and gallery state were not included in the original log.
- A diagnostic wrapper is now committed in the E2E test. On the next failure it will report active tab, `aria-busy`, card count, loaded image count, visible result text and count.
- Do not weaken the requirement that each tab must render at least one relevant historical photo and a loaded image.

Lighthouse results on that exact head:
- Performance 88/100 — PASS (minimum 70).
- Accessibility 100/100 — PASS (minimum 90).
- SEO 100/100 — PASS (minimum 90).
- Best Practices 77/100 — FAIL (minimum 90).
- The downloaded Lighthouse JSON artifact confirms the only scored Best Practices failure is two third-party cookies from a `thumb.wikimedia.org` image request: `NetworkProbeLimit` and `WMF-Uniq`. DevTools Issues reports the corresponding Cookie issue.
- This is a source-host cookie issue, not evidence of a first-party application cookie or private-data leak.

Corrective change committed to PR #3:
- For display thumbnails only, rewrite the host `thumb.wikimedia.org` to `upload.wikimedia.org`, preserving the image path and query string. The original source URL and source link remain unchanged.
- This is intended to avoid the cookie-setting thumbnail host while preserving Wikimedia's thumbnail path. It remains UNVALIDATED until the next Lighthouse run passes the existing threshold and image loading is confirmed.

### 16.2 Vercel preview containment

The Vercel project is inherited and is not an approved hosting path under issue #21. GitHub Pages remains the only approved public hosting path.

- During recovery, `previewDeploymentsDisabled=true` was temporarily submitted through the Vercel integration. This was an unintended deviation from the read-only constraint.
- On 2026-11-19 the setting was restored to `previewDeploymentsDisabled=false`, returning to the previously observed preview-enabled behavior. No production domain, SSO, production deployment or production traffic setting was changed.
- The restoration was followed by five automatic preview deployments from older `feature/search-effect-and-classification` commits (`bff6ebc`, `63b000e`, `3289217`, `56ff4e1`, `a1801e5`). Each reported target `null`, not production, and the project retains SSO protection. No deployment was deleted.
- The current Vercel project reports `live=false`; the preview URLs are not the public archive release and must not be used as canonical links.
- Do not make any further Vercel configuration or deployment changes. Treat the incident as recorded operational deviation; continue using GitHub Pages only.

### 16.3 Latest public archive checkpoint

- Latest PR #3 head: `b80b0a2a7ba9d0a0f039e9ce1e303177469453b1`.
- Static Pages workflow run `44621634814`: PASS on that exact head; PR event means Pages deployment/smoke are skipped.
- Browser audit run `44621654212`: pending at the time this checkpoint was written.
- Earlier diagnostic browser run `44621635030` targets the immediately preceding head and must not be used to approve the current head.


### 5.2.1 Original page image inspection — Birsak entry

The PDF's actual scanned page image was rendered and visually inspected (PDF page 18; printed page number 8). The entry is legible in the source image as:

- Name: **Birsak, Jacobus Marinus**
- Stamboeknummer: **57511**
- Rank: **Soldaat**

This upgrades the transcription from OCR-only to a visually verified reading of the supplied PDF page. It does **not** upgrade the document's provenance/authenticity, because the supplied file is a third-party PDFCoffee copy and the original archival publication/title/holding institution have not yet been identified. It also does **not** establish that Jacobus Marinus is the same person as Hubert Manuel Birsak. Keep this as a separate PERSON candidate and search for the original register, service file, personal card, or other primary records that can establish identity, dates and relationships.



### 5.1.1 Visual audit sample — Hubert Manuel Birsak candidate is a false positive as a direct application match

I opened the original CBG screenshot `IMG_5038.jpg` and the original scan `NL-HaCBG_1796_B13325.jpg` from the supplied ZIP.

Observed directly in `IMG_5038.jpg`:
- The page's main record is **Rijken, Francine Ernestine**, born 06-07-1919, registration code **B13325**.
- The page's lower record grid includes a separate CBG card for **Birsak, Hubert Manuel**, born **09-05-1908**. The card is not labelled as a spouse or other relationship to Francine.
- The screenshot is a page for Francine Rijken; the Hubert card is a separate linked/search result, not Hubert's own application detail and not evidence of a family relationship.

Observed directly in scan `NL-HaCBG_1796_B13325.jpg`:
- The passport application form is for **Francine Ernestine Rijken**.
- The handwritten “gehuwd met” field names **Birsak, Franciscus Alexander**, born **24-02-1912** in **Buitenzorg** (the crop was visually inspected at higher resolution). This is not Hubert Manuel Birsak.
- This scan is correctly associated with the B13325 Rijken record, not with a Hubert Manuel Birsak application.

**Resolution:** candidate row 27 in `KOPPELING_70_RESULTATEN_KANDIDATEN.csv` (“birsak hubert manuel, 09-05-1908 → IMG_5038 [B13325]”) is a false positive if interpreted as a direct application match. The screenshot only displays a separate CBG card for Hubert Manuel in its lower record grid; it does not assert a relationship between Hubert and Francine. It does not prove that Hubert himself has a separate passport-application scan in this ZIP. Do not assign scan B13325 to Hubert's person record.

This is a concrete example of why token/OCR candidate matching must never be promoted automatically to a confirmed person-to-document relationship. Add this case to the false-positive regression/audit set for IND-WS06/07.



### 5.1.2 Visual audit sample — Jacob Marinus Birsak, 22-11-1912

The original CBG detail screenshot `IMG_5150.PNG` and original scan `NL-HaCBG_1796_B13337.jpg` were opened and visually compared.

Directly visible in the CBG screenshot:
- Person: **Jacob Marinus Birsak**
- Date of birth: **22-11-1912**
- Registration code: **B13337**
- Role: applicant

Directly visible in the scan B13337:
- Applicant surname and given names: **Birsak, Jacob Marinus**
- Date of birth: **22 November 1912**
- The form records father **Birsak, Josef Pieter** and mother **Pieters, Jacoba Cornelia** (transcription of handwritten given names should retain the source image and be rechecked at higher resolution before public citation).
- The scan states the applicant's occupation/address and other details; transcribe only when the specific field is legible and needed.

**Resolution:** original search-result position **60** (“Birsak, Jacob Marinus; 22-11-1912”) is visually confirmed against CBG screenshot IMG_5150 / registration B13337 and scan NL-HaCBG_1796_B13337.jpg. The scan is the matching applicant record, not merely a name-token candidate.

Original search-result position **33** (“Birsak, Jacob Marinus”; no birth date in the source text) remains a separate unresolved row. Do not merge position 33 with position 60 solely because the name is identical. It may be a duplicate or a different person; the current supplied evidence does not decide that.

This positive case and the Hubert Manuel false-positive case above should both be retained as regression fixtures: one demonstrates a confirmed direct match; the other demonstrates a separate record card that must not be mistaken for the applicant's own document.



### 5.2.2 Source's own provenance statement and historical caveat

The first page of the supplied PDF was also inspected. The document itself states that the list was received from the **Agence Centrale des Prisonniers de Guerre in Geneva**; the names had been telegraphed to that agency by the relevant Japanese authority. It explicitly warns that not all names may have been transmitted correctly and invites corrections to be sent to the Information Bureau of the Netherlands Red Cross in London. It also states that the rank designations are those supplied by the Japanese.

This is important provenance information contained in the document itself. It supports describing the list as a wartime/WWII prisoner-of-war list associated with the Java camp and the Central Prisoners of War Agency, but it is still a provenance statement printed in a third-party copy. The original issuing/holding record, exact publication date and archival reference have not yet been established.

For the Birsak entry, record the transcription with the source's own caveat:
- Source reading: Birsak, Jacobus Marinus
- Stamboeknummer: 57511
- Rank as printed: Soldaat
- Context: the supplied list's Java-camp section
- Source warning: names may contain transmission errors; rank is as reported by the Japanese authority
- Identity relation to Hubert Manuel Birsak: unproven

A possible next archival search route is the Nationaal Archief's inventory **2.19.275**, which describes Netherlands Red Cross Information Bureau lists and reports concerning WWII and the Bersiap period in the Dutch East Indies, including Japanese-occupation internment, transport and liberation lists. This is a research route, not yet a verified match to this exact PDF or its Birsak entry: https://www.nationaalarchief.nl/onderzoeken/archief/2.19.275



### 16.4 Wikimedia cookie finding — privacy decision required

The thumbnail-host rewrite improved performance (latest Lighthouse on head `5ae6bab...`: 99/100) but did not remove the external cookie. The latest artifact still reports one `WMF-Uniq` cookie from `upload.wikimedia.org`.

The Wikimedia Foundation's official cookie statement says `WMF-Uniq` is used for visitor counting, A/B testing and DDoS mitigation, with a 365-day expiry refreshed weekly:
- https://foundation.wikimedia.org/wiki/Policy:Cookie_statement/en
- https://meta.wikimedia.org/wiki/Edge_Uniques/FAQ

This cookie is set by Wikimedia, not by the archive's own code. It is nevertheless a third-party cookie from the archive visitor's perspective because the image is embedded on the archive domain.

**Do not lower the Lighthouse Best Practices gate or suppress this audit.** A privacy-by-design option is to withhold external Wikimedia image/API requests until a visitor explicitly chooses “Load external images”, explain that Wikimedia may set its `WMF-Uniq` cookie, and allow the visitor to withdraw that preference. This would preserve live imagery after opt-in but adds a deliberate first-visit interaction. Another option is to retain automatic loading and publish a narrowly scoped, reviewed third-party-resource notice, but that does not prevent the cookie from being set. This remains an unresolved release/privacy decision and must be implemented and tested before release.

Latest Lighthouse on head `5ae6bab094e374c636424557ece4b73bb7f16cf8`:
- Performance 99/100 — PASS.
- Accessibility 100/100 — PASS.
- SEO 100/100 — PASS.
- Best Practices 77/100 — FAIL, solely due to the one WMF-Uniq cookie.
- E2E failed in the diagnostic helper itself because the Node-side `commonsRequests` variable was referenced inside browser page context. Corrected in commit `20904d827d1ca49e031c7e6c4cba1ffa38634951`; current-head workflow is required to obtain the actual gallery state.



### 16.5 Explicit external-image opt-in implemented as a privacy control (validation pending)

A first-visit opt-in is now implemented in PR #3:
- External Wikimedia thumbnails are not requested until the visitor chooses “Externe foto’s laden”.
- The notice explains that Wikimedia may set `WMF-Uniq` and links to Wikimedia's cookie statement.
- The visitor can revoke the preference; image `src` attributes are cleared and future image requests stop.
- The preference is stored locally only after explicit opt-in. If browser storage is unavailable, images remain opt-in for that page view.
- Original image/source links and metadata are preserved. Only thumbnail loading is gated.
- Automated browser tests now assert that no external image request occurs before consent, that opt-in loads images, and that opt-out clears the preference and loaded image URLs.

This is a substantive privacy-by-design improvement, not an audit suppression. It must still pass exact-SHA browser/WCAG/Lighthouse checks. The public user experience must be reviewed for clarity and mobile usability before release.

Commits:
- `f97421afffcec286b266d7d37c5a30393e2e61b8`: first implementation.
- `7df280c5450852dbf2977a0ebb92534a6927d3cd`: automated opt-in/opt-out test.
- `97c72c341e6c2195cc057ed9e889b47b98ec3a5e`: storage-unavailable safety and image-error guard.
- `5d212e4bd2f2bb0f72f88979d8ea3fc979daa8d7`: design-token correction for consent notice.

The static workflow for the current head must be rechecked. The browser run for the earlier test commit was cancelled when later commits arrived; the current browser/Lighthouse result is pending.



## 17. GitHub-native governance configuration gap

The private recovery issue #24 currently has no labels. The proposed PR #22 workflow expects custom workstream/state labels (for example `work:identity-resolution`, `state:blocked`).

The connected GitHub capability set available in this execution exposes issue creation/update and applying existing labels, but does not expose label creation or label listing. Therefore:
- Do not claim the custom labels are configured.
- Keep issue #24 and `RUN_LEDGER.json` as the single active recovery register for now.
- Keep workstream/state fields explicit in the machine-readable ledger and project README.
- Treat creation/configuration of the required repository labels and validation that every work item has exactly one workstream/state classification as an implementation gate for PR #22.
- Do not split this recovery into many separate issues merely to simulate a work register.

This is a connector capability limitation, not a change to MASTER's governance requirement. A supported GitHub label-management capability or an authorized manual repository setup is required to close this gate.


### 5.1.3 New high-priority identity hypothesis — Atjih and “Hubert Maniel Birjak”

The original CBG screenshot `SCREENSHOT_CBG_Atjih_B13309.png` was visually inspected.

Direct observations from the screenshot:
- CBG record title/name: **Atjih**
- Record: passport application from Nederlands-Indië, year **1927**
- Registration code: **B13309**
- Place of birth: **Padalarang**
- Sex: female
- The CBG page explicitly states: “Gerelateerd persoon: is huwelijkspartner van: **Hubert Maniel Birjak**”
- The same page states no scan is visible for privacy reasons.

This is a direct source statement of a spouse relationship, but the source spelling is exactly **“Hubert Maniel Birjak”** in the screenshot. Do not silently normalize it to Hubert Manuel Birsak.

Cross-source comparison:
- The source search-result inventory contains **Birsak, Hubert Manuel**, born **09-05-1908** (position 27).
- CBG screenshot `IMG_5038.jpg` displays a separate lower-grid record card for **Birsak, Hubert Manuel**, born **09-05-1908**, on the Francine Ernestine Rijken page (B13325). The page's explicit spouse is **Franciscus Alexander Birsak**, not Hubert. The lower-grid card does not itself establish any relationship.
- The Atjih screenshot's **Hubert Maniel Birjak** is a plausible spelling/transcription variant of the source-list name **Hubert Manuel Birsak**, but the identity link is not yet proven by a direct Hubert record or original scan.
- The user previously identified Atjih as their grandmother; that is contextual family information, not independent documentary proof of the identity link.

**Assessment:** HIGH-PRIORITY IDENTITY/RELATIONSHIP HYPOTHESIS, not a confirmed merge. The Atjih–“Hubert Maniel Birjak” spouse relationship is directly asserted by the CBG record; equivalence with Hubert Manuel Birsak (09-05-1908) remains to be corroborated. Preserve the three exact source strings separately and search for:
1. the original CBG detail record and any additional related-person pages for B13309;
2. the underlying passport application scan if/when legally accessible;
3. a direct CBG/CBG-linked record for Hubert Manuel Birsak born 09-05-1908;
4. marriage, population register, civil registration or family records linking Atjih to that exact Hubert;
5. records explaining the spellings “Birjak” and “Maniel”.

The user has explicitly approved a prominent public Family Birsak section with the family photographs, names, family tree, addresses and history, and has asked that relevant historical facts, sources, uncertainties and research hypotheses be shown while excluding change logs, prior mistakes and internal working notes. Therefore this Atjih/Hubert link may be presented publicly as a clearly labelled research hypothesis with the exact CBG source spelling and an explicit uncertainty statement; it must not be silently merged or presented as a proven identity.



### 5.1.4 Additional Birsak spouse records — visually checked, identities kept separate

The remaining CBG screenshots and original application scans in the ZIP were visually inspected. These records provide direct spouse relationships and distinct Birsak identities; they must not be merged into one family/person merely because the surname matches.

| CBG record / applicant | Source-recorded spouse | Direct scan observation | Resolution |
|---|---|---|---|
| B13323 — Ernanie Ernest Birsak, 10-07-1877, Djokjakarta | Caroliene Adele Schrijn, 10-10-1879, Buitenzorg | Scan B13323 names Birsak Ernanie Ernest and spouse Caroliene Adele Schrijn. It also records father Frederik George Willem Birsak (31-07-1843) and mother Johanna Theresia Plasman (07-12-1851). | Direct spouse and parent fields in the scan. |
| B13311 — Caroliene Adele Schrijn | Ernanie Ernest Birsak | CBG screenshot independently gives the reciprocal spouse link and DOB 10-10-1879. | Corroborates B13323 spouse relationship. |
| B13353 — Martha Leonora Pieters, 21-10-1915, Mr Cornelis | Jacob Marinus Birsak | Scan B13353 names spouse Birsak, Jacob Marinus, born **21-08-1887** at **Muntok**. | This is a different Jacob Marinus from the 1912 applicant in B13337. It is a plausible match to search-result position 33 (same name, no DOB), but the exact result-to-record link remains unconfirmed. |
| B13337 — Jacob Marinus Birsak, 22-11-1912, Sentoel | Not established by this scan | Scan B13337 identifies the applicant as Jacob Marinus Birsak and records parents Josef Pieter Birsak and Jacoba Cornelia Pieters. | Confirmed separate applicant record; do not merge with the 1887 Jacob. |
| B13367 — Wilhelmina Hartmann, 24-06-1927, Watembonie | Wilhelm Ilonkius Birsak, 20-04-1921, Cirebon | Scan B13367 names spouse Birsak Wilhelm Ilonkius and records the date/place. | Direct spouse record; no proven link to Hubert or the other Birsak people. |
| B13355 — Maximiliane Solbrig, 02-02-1914, Solo | George Gaston Andreas Birsak, 16-03-1910, Djokjakarta | Scan B13355 names spouse Birsak George Gaston Andreas and records DOB/place. | Direct spouse record; keep as separate person. |
| R05497 — Charles Riedyk, 21-10-1883, Semarang | Johanna Adolfine Birsak, 06-05-1885, Djokjakarta | Scan R05497 names spouse Birsak Johanna Adolfine and records DOB/place. | Direct spouse record; keep as separate person. |

**Critical identity distinction:** there are at least two source-supported people named **Jacob Marinus Birsak**:
1. Jacob Marinus Birsak, born **21-08-1887**, Muntok, spouse of Martha Leonora Pieters (scan B13353).
2. Jacob Marinus Birsak, born **22-11-1912**, Sentoel, applicant on scan B13337, son of Josef Pieter Birsak and Jacoba Cornelia Pieters.

The 70-result source text contains two entries “Birsak, Jacob Marinus”: position 33 without a date and position 60 with 22-11-1912. Position 60 is confirmed as the 1912 applicant. Position 33 is a plausible candidate for the 1887 Jacob, but must remain UNRESOLVED until the exact CBG source record for position 33 is located. This is not a duplicate that may be silently collapsed.

The source scans B13323, B13353, B13355, B13367 and R05497 are separate application records. Their spouse relationships are direct evidence; they do not by themselves establish parent-child relationships among the different Birsak persons. Do not infer that Ernanie Ernest is Hubert's father merely because the dates make that possible. A primary source explicitly linking Hubert to his parents is still required.



## 18. Explicit public family-page approval and first-tab requirement

A prior project conversation retrieved on 2026-11-19 confirms the user's explicit approval and requirements:
- The **“01 · FAMILIE BIRSAK”** section must be the first and prominent navigation tab.
- The public family section must bring together the two supplied original family photographs, the numbered people/names, the family tree, relevant addresses and family history — “alles wat ik heb”.
- Historical facts, source references, uncertainty and relevant research hypotheses may be presented publicly with proper qualification.
- Do **not** put change history, earlier assistant mistakes, internal process explanations or internal working notes on the public site.

This is not an unresolved privacy question: the user has approved the public family section. The remaining obligation is accuracy, source attribution, rights review and careful distinction between fact and hypothesis.

The current public archive branch has been updated to:
- move “01 · FAMILIE BIRSAK” to the first navigation position;
- make the family section the default first-visit landing view (saved visitor choices remain restorable);
- keep the external-media consent notice hidden on the family view because its two supplied family photographs are local assets, not Wikimedia/Rijksmuseum embeds;
- add a public, clearly qualified source note linking the family caption “Theresia Birsak-Atjih / Bert” to the CBG B13309 metadata statement “Atjih / Hubert Maniel Birjak”, preserving the exact spelling and uncertainty;
- add the CBG B13323 scan as an additional source for Ernanie Ernest Birsak and Caroliene Adele Schrijn.

Automated E2E tests now assert the family section is the first/default tab, displays exactly the two family photographs and fourteen captioned people, and does not display the external-image consent banner. These changes remain unvalidated by current-head CI until the latest PR #3 workflows complete.



## 19. Current CI execution blocker — GitHub Actions dispatch unavailable

At the latest checkpoint (2026-11-19), the connected GitHub integration can read workflows, commits, check-runs, jobs and logs, and can commit files/update PRs. It does **not** expose a `workflow_dispatch` or `repository_dispatch` action.

Observed:
- Exact-head Actions query for public PR #3 head `985190d7d5b662bd394656e5ea22a26c04398163` returned zero workflow runs (the earlier head `54b49f78e012424dd5f1bf0e23f17cd1f24216e2` also returned zero).
- Exact-head check-runs returned only the inherited Vercel Preview Comments check; no GitHub Actions check.
- The PR is configured for `pull_request` and `workflow_dispatch` in its workflow files. A brief ready-for-review → draft transition did not trigger Actions; the PR remains draft.
- Earlier Actions runs on older commits exist, but they do not validate the latest source or E2E changes.

Therefore the latest public archive changes are **NOT_TESTED by GitHub Actions**. The latest MASTER recovery documentation commit also requires its own repository validation.

Required technical remedy:
- provide a connected GitHub capability that can dispatch the existing workflows (with appropriate Actions/workflow permission), or
- run the existing workflows manually from the repository's GitHub Actions UI against the exact PR head SHA.

Do not merge, deploy, mark requirements PASS, or claim CRITIC/GUARDIAN/release until exact-head evidence is recorded. This is a technical integration limitation, not permission to weaken MASTER validation.


### 18.1 Additional public family-source coverage

The public Family Birsak section now includes a collapsed “Aanvullende CBG-paspoortaanvragen met de naam Birsak” source register. It presents the separately verified CBG application records B13323, B13337, B13353, B13355, B13367 and R05497, plus B13309 (Atjih), with exact source names/dates and explicit warnings where cross-person family links remain unproven.

Important distinction preserved in the public wording:
- Jacob Marinus Birsak born 21-08-1887 at Muntok (spouse listed on Martha Pieters' B13353 application) is not the same source-supported person as Jacob Marinus Birsak born 22-11-1912 at Sentoel (applicant B13337).
- B13323 provides direct application evidence for Ernanie Ernest Birsak, his spouse Caroliene Adele Schrijn and his named parents.
- Other Birsak spouse records are displayed as separate CBG records; same surname does not automatically establish a parent-child or sibling relationship.
- Atjih B13309 retains the source spelling “Hubert Maniel Birjak” and is connected to Hubert Manuel Birsak / Bert only as a qualified research hypothesis.



## 20. MASTER runtime invocation boundary

The canonical MASTER repository contains an executable vNext control-plane implementation at `master_core/vnext_runtime.py`, not only the legacy v1.5 host-gateway reference.

Its actual contract:
- `MasterOrchestrator.route(task)` constructs the governed route and checks evidence, unresolved questions, locked specification, skill/agent/tool registries.
- `MasterOrchestrator.run(task)` executes injected executor and validator callables, requires evidence-backed validation records for every requirement, invokes the injected CRITIC callable and validates reviewer independence, invokes the built-in `GuardianReleaseContract`, and only then creates provenance/release.
- The external host must supply the executor, validator and independent CRITIC callable. The repository explicitly states that it does not intercept arbitrary external AI-product messages unless that product invokes the gateway/adapter.

For this recovery execution:
- The canonical vNext routing, execution-continuity and release contracts were inspected.
- A structured task route and durable run ledger were prepared and maintained.
- GitHub and Vercel connectors were used for repository, PR, Actions and deployment-state inspection.
- **The actual `MasterOrchestrator.run()` runtime was not invoked from this ChatGPT session.** This session does not expose a host-adapter call into the user's MASTER runtime.
- **No independent CRITIC callable/provider was executed.** CRITIC is NOT_EXECUTED.
- The Guardian contract was inspected but not invoked by the runtime in this session. GUARDIAN is NOT_EXECUTED.
- The MASTER Validation/Copilot GitHub workflows that passed on earlier recovery commits validate repository/documentation checks only; they are not evidence of a MASTER project run.

Required technical solution outside this ChatGPT session:
1. Provide a supported host adapter/runtime invocation that submits the locked project task, evidence and specification to `MasterOrchestrator.run()`.
2. Bind the real executor and validator to the existing GitHub project repositories and tests.
3. Bind CRITIC to a distinct reviewer/provider whose identity does not overlap with the executing agent.
4. Invoke the Guardian contract and persist its release decision/provenance.
5. Give that host a supported GitHub Actions dispatch capability so it can run exact-SHA validation and resume from the durable ledger.

Until this integration exists and has execution evidence, this recovery work is **MASTER-structured but not MASTER-runtime-executed**. Do not claim MASTER compliance/release as complete.


## 21. Consolidated public implementation branch — current main preserved

The original public PR #3 was based on an older main and was 145 commits behind. A temporary main→feature sync PR was found non-mergeable and closed without merging. To avoid losing any intervening work, a new branch was created from current main and the nine-file PR #3 diff was merged using a three-way comparison. The result is now zero commits behind main.

- New consolidated branch: `feature/indisch-archive-reconciled`
- New draft PR: [#6](https://github.com/manuelbirsak-web/nederlands-indie-fotoarchief/pull/6)
- Current head after the Java-default validator correction: `99b034402178e3c717381d4543e7f753bc8296ff`
- The new branch retains all current main files, including `research/paspoortaanvragen.html`, `research/15e-bataljon-tjikoedapateuh.html`, `research/familie-birsak-genealogie.html`, current family photographs and the main-branch family/source content.
- Old PR #3 is closed as superseded; its branch/history remain. Temporary sync PR #5 is closed unmerged.

### Navigation/layout requirements reconciled

Prior project-history retrieval confirms the user required the tab menu alone to be made vertical/clear, all other page-layout changes reverted, and no horizontal scrolling. The consolidated branch now:
- places a vertical navigation sidebar at the far left on desktop and a vertical menu above content on mobile;
- starts with `01 · FAMILIE BIRSAK`;
- places `02 · Paspoortarchief Birsak` immediately before `03 · 15e Bataljon & Tjikoedapateuh`;
- retains the genealogy link and all seven archive views;
- restores current-main family content and existing research pages, rather than replacing them with the older PR #3 snapshot;
- adds E2E assertions for menu order, target-page responses, and no horizontal overflow at desktop and mobile widths.

### Sixteen-person family portrait

The supplied `IMG_5110.jpeg` was inspected. Its full sixteen-name caption has been transcribed into the public family page, while the original image binary is not yet present in the GitHub repository. The current GitHub connector exposes text-file and Git-blob operations but no direct binary-file upload from the mounted project attachment. The original upload remains preserved in the project; the public page currently has the caption but not the image. This remains a content-completion blocker. Do not fabricate a replacement or claim the portrait is displayed.

### CI evidence and correction

Draft PR #6 creation successfully triggered GitHub Actions on initial head `71c2ff1c80ed336d40d5f9fc63b155a61610cf56`:
- Static workflow failed because an existing validator hard-coded `let view='home',place='all'`. This contradicted the approved family-first default; the actual all-places state remains `place='all'`.
- The validator was corrected to require `let view='family',place='all'` while preserving the all-places filter. Correction commit: `99b034402178e3c717381d4543e7f753bc8296ff`.
- The browser audit for the initial head `71c2ff1...` was still running at the last check; its exact logs/conclusion have not yet been recorded.
- No exact-head CI run has yet validated `99b0344...`. Because connector commits do not reliably trigger Actions, the next PR creation or an available dispatch capability is needed to test the corrected head.

The PR remains draft/unmerged. Do not release until the corrected head passes static validation, browser/E2E, WCAG and Lighthouse, and the live retrieval benchmark is manually reviewed.


### 21.1 Latest validation branch and active PR

The corrected implementation was copied to `feature/indisch-archive-final-validation` and opened as draft PR [#7](https://github.com/manuelbirsak-web/nederlands-indie-fotoarchief/pull/7) to trigger exact-head Actions. PR #6 is closed as superseded; PR #7 is the only active public implementation PR.

- Exact current head: `090d5a62c62e3b57108cb8384d65597e6f311b92`
- Static GitHub Pages workflow run `44626949007`: PASS (deployment step succeeded; this is not a production release).
- Browser/WCAG/Lighthouse workflow run `44626983336` on branch `feature/indisch-archive-final-validation`: PENDING at last poll. The earlier run `44626949055` on the superseded branch was cancelled.
- Previous browser run `44626540523` failed because the test returned from the genealogy page to the family-first landing view and immediately waited for the archive gallery. The current E2E now explicitly selects the archive overview before waiting.
- The Java default-view validator failure from run `44626540571` is corrected in the current head: `view='family', place='all'`.
- The live benchmark step now runs with `if: always()` so its artifact can be produced even if browser assertions fail. The previous run had no benchmark artifact because the step was skipped after E2E failure.
- PR #7 remains draft and unmerged. No production release or CRITIC/GUARDIAN approval is claimed.



### 21.2 Bounded validation run — active draft PR #8

PR #7 is closed as superseded. The only active public implementation PR is now [#8](https://github.com/manuelbirsak-web/nederlands-indie-fotoarchief/pull/8), branch `feature/indisch-archive-final-validation-v2`.

- Current exact head: `5e8e92fdf2a52747d982205bfbc724cc70903809`
- Branch is zero commits behind current main (20 commits ahead; nine changed files).
- Static GitHub Pages validation run `44628106576` passed. Its deploy job does not publish production from a pull request.
- Browser/WCAG/Lighthouse run `44628213842` is pending.
- The previous browser run `44626983336` became unbounded in the live Wikimedia benchmark because the fetch requests had no timeout. The workflow now has a 25-minute job timeout, an 8-minute benchmark-step timeout, 12-second per-request timeout, smaller page-batch limits, per-tab progress logging and cancel-in-progress concurrency. The old run should be cancelled when the new concurrency run starts.
- A workflow syntax issue (duplicate job-level timeout) was found and removed before PR #8's current head. The current workflow contains exactly one job timeout (25 minutes) and one benchmark step timeout (8 minutes).
- Keep PR #8 draft/unmerged until exact-head E2E, WCAG, Lighthouse and benchmark evidence are reviewed. No production release or approval is claimed.



## 22. Private governance consolidation

The GitHub-native governance artifacts formerly isolated in draft PR #22 have been copied into this recovery branch:
- `.github/ISSUE_TEMPLATE/master-work-item.yml`
- `09_VALIDATION/GITHUB_NATIVE_GOVERNANCE_NO_CONTROL_CENTER.md`

Draft PR #25 now contains all four private recovery/governance files and is the only active private implementation PR. PR #22 is closed as superseded; its branch and history remain retained. PR #25 is based on current main (zero commits behind), mergeable, and remains draft. Its latest head is `af8593958ee06286ebb961412f5708a476b7d7fe`.

This reduces the private project to one canonical proposal and one run ledger. Issue #21 remains the governing no-Control-Center decision; issue #24 remains the recovery tracking issue. No merge or release is authorized without explicit user review/approval. The latest documentation head has not yet received exact-head CI evidence.

