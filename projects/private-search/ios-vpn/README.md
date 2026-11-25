# PRIVATE SEARCH — iPhone VPN

Status: BLOCKED / pilot design only (25 Nov 2026; evidence revision v4.1).

## Accepted decisions
- Personally owned iPhone; owner accepts broader Device Enrollment MDM permissions, including possible remote erase.
- SimpleMDM Enroll by Link Device Enrollment; not User Enrollment; unsupervised and owner-removable.
- hide.me provider; Apple native IKEv2/IPsec; no VPN app/client app.
- Apple DDM Always-On on Wi-Fi + Cellular; full tunnel; fail-closed.
- No production release until all critical tests pass with evidence and independent CRITIC + GUARDIAN.

## Evidence
- Apple documents iOS 27 Always-On DDM for Device Enrollment (including unsupervised devices); User Enrollment is not supported.
- Apple IKEv2 DDM requires HostName, LocalIdentifier, RemoteIdentifier and Authentication.
- EAP-only uses Authentication.Method=None and ExtendedAuth.Enabled=true; a credential asset reference is required.
- SimpleMDM release notes dated 29 Oct 2026 confirm custom DDM asset declarations, including credential assets, referenced by payload UUID. Its custom declaration UI/API and device assignment are documented.
- This does not yet prove the exact nested Always-On IKEv2 payload, secure credential DataURL hosting/retrieval, dependency ordering or end-to-end activation.
- hide.me public iOS IKEv2 guide specifies server from member area, Remote ID hide.me, and account/password. It does not specify LocalIdentifier or certify DDM Always-On.
- hide.me's separate SSTP guide mentions username and EAP-MSCHAPv2 for SSTP Connect only; those values must not be assumed for native IKEv2.

## Hard blockers
1. hide.me written confirmation of native IKEv2 authentication method, LocalIdentifier, username format, server FQDN, DNS, IPv6, MOBIKE and crypto proposals.
2. SimpleMDM written confirmation of nested Always-On IKEv2 DDM, secure DataURL delivery, asset dependency ordering, status/error visibility and least-privilege destructive-action controls.
3. Spare-device pilot, recovery test and all 18 critical tests.
4. Independent CRITIC and GUARDIAN PASS.

No credentials or guessed endpoint values belong in this repository. Production remains NO-GO.

See `technical-findings.md`, `provider-request.md`, `mdm-request.md`, `acceptance-tests.md`, and `release-gate.json`.
