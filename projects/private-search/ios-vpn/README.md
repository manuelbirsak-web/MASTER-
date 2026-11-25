# PRIVATE SEARCH — iPhone VPN

Status: BLOCKED / pilot design only (25 Nov 2026; evidence revision v4.2).

## Accepted decisions
- Personally owned iPhone; owner accepts broader Device Enrollment MDM permissions, including possible remote erase.
- SimpleMDM Enroll by Link Device Enrollment; not User Enrollment; unsupervised and owner-removable.
- hide.me provider; Apple native IKEv2/IPsec; no VPN app/client app.
- Apple DDM Always-On on Wi-Fi + Cellular; full tunnel; fail-closed.
- Apple IKEv2 DDM requires iOS 27 or later; Device Enrollment or Automated Device Enrollment; supervision is not required.
- No production release until all critical tests pass with evidence and independent CRITIC + GUARDIAN.

## Evidence
- Apple IKEv2 DDM is available on iOS/iPadOS 27+, requires no supervision, and supports Device Enrollment and Automated Device Enrollment. HostName, LocalIdentifier, RemoteIdentifier and Authentication are required.
- Apple documents EAP-only authentication through ExtendedAuth; the credential asset is a required dependency for username/password authentication.
- SimpleMDM's 29 Oct 2026 release notes confirm custom DDM asset declarations, including credential assets, referenced by payload UUID. Its API documents declaration creation/update/download and device assignment. DDM status reports create device log entries.
- These capabilities do not prove the exact nested Always-On IKEv2 payload, secure credential DataURL hosting/retrieval, dependency ordering, or full support coverage.
- hide.me public iOS IKEv2 guide specifies server from member area, Remote ID hide.me, and account/password. It does not specify LocalIdentifier or certify DDM Always-On.
- hide.me's separate SSTP guide mentions EAP-MSCHAPv2 for SSTP Connect only; those settings must not be assumed for native IKEv2.

## Hard blockers
1. hide.me written confirmation of native IKEv2 authentication method, LocalIdentifier, username format, server FQDN, DNS, IPv6, MOBIKE and crypto proposals.
2. SimpleMDM written confirmation of nested Always-On IKEv2 DDM, secure DataURL delivery, asset dependency ordering, status/error visibility and least-privilege destructive-action controls.
3. Spare-device pilot, recovery test and all 18 critical tests.
4. Independent CRITIC and GUARDIAN PASS.

## Support submission state
- Both public support forms were inspected. No login is required for either form.
- hide.me form requires email, category (Technical) and problem description.
- SimpleMDM form requires full name, email, subject and description; select Technical and SimpleMDM.
- Neither request has been submitted. No ticket ID or vendor response exists.
- Do not submit until the account email is supplied and the user explicitly authorizes sending the two support requests.

No credentials or guessed endpoint values belong in this repository. Production remains NO-GO.

See `technical-findings.md`, `provider-request.md`, `mdm-request.md`, `acceptance-tests.md`, `support-submission-checklist.md`, and `release-gate.json`.
