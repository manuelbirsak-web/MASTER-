# Acceptance tests — PRIVATE SEARCH iPhone / hide.me / SimpleMDM

Pilot device designated by owner: iPhone 15 Pro, currently observed on iOS 26.5.2. Owner explicitly authorized use of this device for the temporary SimpleMDM Device Enrollment pilot, including the previously disclosed MDM permission and remote-erase implications. Enrollment has NOT been performed. Before enrollment, create and verify a current backup, update to iOS 27 or later, and verify recovery/account access. Primary production target remains the iPhone 17 Pro on iOS 27.2.1 and must not be enrolled before all pilot gates pass.

Owner has accepted personal Device Enrollment and broader MDM permissions, including potential remote erase. Apple IKEv2 DDM requires iOS 27 or later; Device Enrollment is supported without supervision. User Enrollment is not supported.

Execution policy: build and test iteratively on the designated spare iPhone. Vendor replies are useful evidence but are not a prerequisite. Where documentation is incomplete, isolate one variable at a time, test safely, record evidence and iterate. Do not invent secrets, endpoints or provider-specific values.

Record per test: timestamp, iOS build, MDM config version, hide.me endpoint source, network, method, result, evidence reference and tester. Record whether each value is documented, vendor-confirmed or empirically validated.

## Critical — all must PASS before release
1. No hide.me or third-party VPN app; native iOS tunnel only.
2. Enrollment is Device Enrollment, not User Enrollment; profile healthy.
3. Always-On DDM declaration acknowledged without errors.
4. HostName, LocalIdentifier and RemoteIdentifier are valid and empirically verified; record source for each value. Apple DDM's EAP-only path implies EAP-MSCHAPv2 when ExtendedAuth is enabled, so prove hide.me accepts this exact method for native IKEv2 before treating the username/password path as viable. Vendor confirmation is not mandatory if safe testing proves the configuration.
5. Credential asset delivered securely through the Apple user/password asset schema; verify HTTPS DataURL fetch, MDM device authentication, correct payload UUID reference and no password in declarations, source, exports, tickets or logs.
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

## Block policy
- A failed first test, unknown parameter or unanswered vendor ticket triggers investigation and iteration, not BLOCK.
- A technical BLOCK requires reproducible evidence that a mandatory capability cannot be implemented with any supported configuration or viable workaround.
- Any critical FAIL or NOT TESTED means RELEASE NO-GO, but does not automatically stop the build.
- No primary-phone rollout before spare-device pilot, evidence, independent CRITIC and GUARDIAN.
