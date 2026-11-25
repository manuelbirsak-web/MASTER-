# PRIVATE SEARCH — iPhone VPN

Status: BLOCKED / pilot design only (25 Nov 2026).

## Accepted decisions
- Personally owned iPhone; owner accepts broader Device Enrollment MDM permissions, including possible remote erase.
- SimpleMDM Enroll by Link Device Enrollment; not User Enrollment; unsupervised and owner-removable.
- hide.me provider; Apple native IKEv2/IPsec; no VPN app/client app.
- Apple DDM Always-On on Wi-Fi + Cellular; full tunnel; fail-closed.
- No production release until all critical tests pass with evidence and independent CRITIC + GUARDIAN.

## Evidence
- Apple Always-On DDM supports iOS Device Enrollment, not User Enrollment.
- Apple IKEv2 DDM requires HostName, LocalIdentifier, RemoteIdentifier and Authentication.
- EAP-only: Authentication.Method=None and ExtendedAuth.Enabled=true; Apple specifies EAP-MSCHAPv2 and a credential asset reference.
- SimpleMDM API documents custom DDM declarations and asset declarations, including device assignment. Exact end-to-end tunnel and secure credential DataURL support still requires written confirmation.
- hide.me public iOS IKEv2 guide specifies server from member area, Remote ID hide.me, account/password. It does not specify LocalIdentifier or certify DDM Always-On.

## Hard blockers
1. hide.me written confirmation of EAP method, LocalIdentifier, username format, server FQDN, DNS, IPv6, MOBIKE and crypto proposals.
2. SimpleMDM written confirmation of nested Always-On IKEv2 DDM, credential asset reference, secure DataURL delivery and DDM status visibility.
3. Spare-device pilot and all 18 critical tests.

No credentials or guessed endpoint values belong in this repository. Production remains NO-GO.

See `technical-findings.md`, `provider-request.md`, `mdm-request.md`, `acceptance-tests.md`, and `release-gate.json`.
