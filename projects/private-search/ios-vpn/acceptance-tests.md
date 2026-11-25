# Acceptance tests — PRIVATE SEARCH iPhone / hide.me / SimpleMDM

Owner has accepted personal Device Enrollment and broader MDM permissions, including potential remote erase. Apple IKEv2 DDM requires iOS 27 or later; Device Enrollment is supported without supervision. User Enrollment is not supported.

Record per test: timestamp, iOS build, MDM config version, hide.me endpoint, network, method, result, evidence reference and tester. Use a spare iPhone with matching iOS build.

## Critical — all must PASS
1. No hide.me or third-party VPN app; native iOS tunnel only.
2. Enrollment is Device Enrollment, not User Enrollment; profile healthy.
3. Always-On DDM declaration acknowledged without errors.
4. HostName, LocalIdentifier, RemoteIdentifier and EAP method match hide.me written confirmation.
5. Credential asset delivered securely; no password in declarations, source, exports, tickets or logs.
6. Server certificate / Remote ID validation succeeds without bypass.
7. IPv4 egress is hide.me, not home/mobile ISP.
8. IPv6 is tunnelled or blocked; no ISP IPv6 leak.
9. DNS only uses confirmed VPN resolver(s); no ISP DNS leak.
10. Safari and at least three other apps use VPN egress.
11. Wi-Fi to cellular transition: tunnel maintained or traffic dropped; no direct fallback.
12. Cellular to Wi-Fi transition: same.
13. Controlled tunnel outage: normal traffic drops; no direct egress, accounting for documented Apple system exceptions.
14. Bad credentials / endpoint unreachable: no direct fallback.
15. Reboot restores Always-On before ordinary app traffic.
16. UIToggleEnabled=false prevents user toggle-off while managed.
17. Credential rotation works without fallback.
18. Recovery and unenrollment test succeeds; owner understands removing MDM removes enforcement.

## High priority
- Captive portal and minimal exceptions.
- APNs, iMessage, push, calling, voicemail, AirPrint, local network and Apple Watch behavior.
- MOBIKE, NAT keepalive, MTU, streaming, video calls and banking apps.
- MDM MFA, least privilege, audit logs and retention.
- hide.me account recovery and endpoint change procedure.

## Release gate
Any critical FAIL or NOT TESTED = NO-GO. Unknown hide.me LocalIdentifier/authentication/DNS/IPv6 = NO-GO. No primary-phone rollout before spare-device pilot, evidence, independent CRITIC and GUARDIAN.
