# PRIVATE SEARCH — iPhone VPN

Status: BUILD IN PROGRESS / RELEASE NOT YET ELIGIBLE (25 Nov 2026).

## Accepted decisions
- Personally owned iPhone; owner accepts broader Device Enrollment MDM permissions, including possible remote erase.
- SimpleMDM Enroll by Link Device Enrollment; not User Enrollment; unsupervised and owner-removable.
- hide.me provider; Apple native IKEv2/IPsec; no VPN app/client app.
- Apple DDM Always-On on Wi-Fi + Cellular; full tunnel; fail-closed.
- Apple IKEv2 DDM requires iOS 27 or later; Device Enrollment or Automated Device Enrollment; supervision is not required.
- No production release until all critical tests pass with evidence and independent CRITIC + GUARDIAN.

## Execution policy — BUILD FIRST
- Use iterative BUILD → DEPLOY TO TEST DEVICE → TEST → GAP ANALYSIS → FIX → RE-TEST.
- Uncertainty, unanswered vendor questions, undocumented behavior and a failed first attempt are not build blockers.
- Use official documentation and safe, reversible experiments on a spare/test iPhone. Record every hypothesis, configuration revision, observed result and recovery step.
- Do not invent credentials, server FQDNs, LocalIdentifier values, cryptographic parameters or provider-specific behavior. Obtain candidate values from official account pages/documentation or isolate the unknown as a test variable.
- A BLOCK is permitted only after evidence shows a required capability is technically impossible or no viable supported implementation/workaround exists.
- Vendor support is a parallel evidence channel, not a prerequisite to continue building or testing.
- Release remains separately gated: no primary-device rollout until all critical acceptance tests pass, recovery is proven, and CRITIC + GUARDIAN pass.

## Evidence
- Apple IKEv2 DDM is available on iOS/iPadOS 27+, requires no supervision, and supports Device Enrollment and Automated Device Enrollment. HostName, LocalIdentifier, RemoteIdentifier and Authentication are required.
- Apple documents EAP-only authentication through ExtendedAuth; the credential asset is a required dependency for username/password authentication.
- SimpleMDM's 29 Oct 2026 release notes confirm custom DDM asset declarations, including credential assets, referenced by payload UUID. Its API documents declaration creation/update/download and device assignment. DDM status reports create device log entries.
- These capabilities do not prove the exact nested Always-On IKEv2 payload, secure credential DataURL hosting/retrieval, dependency ordering, or full support coverage. These are test hypotheses, not automatic blockers.
- hide.me public iOS IKEv2 guide specifies server from member area, Remote ID hide.me, and account/password. It does not specify LocalIdentifier or certify DDM Always-On.
- hide.me's separate SSTP guide mentions EAP-MSCHAPv2 for SSTP Connect only; those settings must not be assumed for native IKEv2.

## Release gates
1. All 18 critical acceptance tests PASS with evidence on a spare/test iPhone.
2. No credential or secret is committed to source control or exposed in logs.
3. Recovery and unenrollment are proven on the test device.
4. Independent CRITIC and GUARDIAN PASS.
5. No unresolved critical security defect or technically unresolvable requirement.

## Support submission state
- SimpleMDM ticket 760357 was submitted; no substantive reply was found in the latest recorded mailbox check.
- hide.me email request was sent; automated receipt reference LNGV40-EYGM9W confirms receipt only, not technical compatibility.
- Keep vendor follow-up running in parallel. Do not wait for replies before continuing reversible build/test work.

No credentials or guessed endpoint values belong in this repository. Production remains NO-GO until release gates pass.

See `no-wait-execution-plan.md`, `technical-findings.md`, `ddm-declaration-plan.md`, `provider-request.md`, `mdm-request.md`, `acceptance-tests.md`, `support-submission-checklist.md`, and `release-gate.json`.
