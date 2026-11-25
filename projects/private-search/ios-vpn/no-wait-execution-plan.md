# No-wait execution plan — PRIVATE SEARCH

Decision date: 2026-11-25
Status: PREPARATION STARTED; physical pilot pending spare iPhone availability.

## Selected route

Continue with the existing SimpleMDM tenant/trial and Apple-native IKEv2 + DDM Always-On design. Do not switch to an unverified free MDM or VPN app.

Why:
- Apple officially supports the DDM Always-On VPN declaration on iOS 27+, without supervision, through Device Enrollment or Automated Device Enrollment.
- Apple documents IKEv2 and Always-On as separate network DDM configurations and documents credential assets.
- SimpleMDM publicly documents custom declarations and, in release notes dated 2026-10-29, custom DDM asset declarations including credentials referenced by payload UUID.
- SimpleMDM offers a 30-day free trial with no credit card and unrestricted functionality during the trial.
- No alternative free MDM located in this research had equally direct, verifiable documentation for custom Apple DDM credential asset declarations and the target workflow.
- SimpleMDM's support warning that its platform is intended for organizationally owned devices is recorded as a high-risk suitability warning. It is not evidence that Apple Device Enrollment or this exact DDM configuration is technically impossible. Continue only on the explicitly designated spare test device; do not enroll the primary phone.

## No-wait policy

Do not wait for hide.me or SimpleMDM support replies before continuing reversible build preparation. Vendor support remains a parallel evidence channel.

## Execution sequence

### Phase 0 — can be done now, no device enrollment
1. Preserve current branch and checkpoints.
2. Validate JSON template syntax and ensure all unresolved values remain explicit placeholders.
3. Validate declaration body shape against Apple's published DDM schema and keep declaration envelope separate from payload body.
4. Prepare credential asset declaration using only schema placeholders; never insert actual username/password in GitHub.
5. Prepare staged assignment plan: first declaration/asset to spare device only, observe DDM status/logs, then VPN declaration.
6. Prepare recovery/unenrollment procedure and evidence capture checklist.
7. Prepare test matrix for Wi-Fi, cellular, IPv4, IPv6, DNS, tunnel outage, reboot, credential failure and recovery.

### Phase 1 — when the designated iPhone 15 Pro is available
1. Confirm exact iOS version is 27 or later. If not, update after verified backup.
2. Confirm backup, Apple Account recovery, passcode and device availability.
3. Enroll by SimpleMDM Device Enrollment (not User Enrollment); device remains unsupervised.
4. Confirm device check-in and recovery route before assigning any VPN declaration.
5. Assign credential asset test with non-production test credential only; inspect DDM asset status and device logs.
6. Assign IKEv2/Always-On declaration only after asset delivery is confirmed.
7. Run acceptance tests one at a time, record evidence and revert/fix on failure.

### Safety rules
- No primary iPhone enrollment.
- No production VPN credentials in source control, logs, screenshots or tickets.
- No guessed LocalIdentifier, server hostname, EAP settings, DNS or crypto proposals.
- Do not disable certificate validation or leak protection to make a test pass.
- A failed test is a gap to investigate, not automatically a build blocker.
- Release remains NO-GO until all 18 critical tests pass, recovery is proven, CRITIC and GUARDIAN independently pass.

## Evaluated alternatives

- Mosyle Business FREE: public page advertises a free tier up to 30 devices and broad Apple MDM protocol support. Public evidence reviewed did not establish support for arbitrary custom DDM Always-On + credential asset payloads; not selected as the fastest verified route.
- myMDM: advertises free self-hosted Apple DDM, but exact support for this nested Apple Always-On IKEv2 + credential asset workflow and production maturity were not established; not selected for a security-critical pilot.
- NanoMDM + KMFDDM: open-source path, but KMFDDM explicitly labels itself experimental and requires infrastructure/engineering; not the no-wait route.
- SimpleMDM: selected because it already documents the relevant custom declaration and credential asset primitives and offers an immediate 30-day no-card trial. Exact end-to-end behavior still needs spare-device testing.

## Public evidence
- Apple Always-On DDM: https://support.apple.com/en-mide/guide/deployment/dep00e2509ce/web
- Apple DDM declaration type/schema: https://developer.apple.com/documentation/devicemanagement/networkvpnalwayson
- Apple DDM feature updates: https://support.apple.com/guide/deployment/device-management-updates-depd638aa061/web
- SimpleMDM free trial: https://simplemdm.com/trial/
- SimpleMDM custom declarations: https://simplemdm.pdq.com/hc/en-us/articles/41221699027227-Custom-Declarations
- SimpleMDM credential asset support release note: https://simplemdm.pdq.com/hc/en-us/articles/12599370486043-Release-Notes
- Mosyle Business pricing: https://business.mosyle.com/
- myMDM: https://mymdm.org/
- KMFDDM experimental warning: https://github.com/jessepeterson/kmfddm

## Current hard dependency
The designated spare iPhone 15 Pro is unavailable until 2026-11-26 per the existing project record. Therefore physical enrollment/runtime validation cannot be executed before that device is available. This is a real-world device-availability dependency, not a vendor-response wait.
