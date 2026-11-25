# hide.me technical request

**Subject:** Native iOS IKEv2 with Apple DDM Always-On — no VPN app

We intend to use hide.me on a personally owned iPhone through Apple's built-in IKEv2/IPsec client, configured by Apple DDM Always-On via SimpleMDM. No hide.me app or other VPN client will be installed.

Please confirm specifically for **native Apple IKEv2** (not SSTP Connect, OpenVPN or a third-party client). Your separate SSTP Connect instructions mention EAP-MSCHAPv2 and a username format; we will not assume those settings apply to IKEv2.

Please confirm specifically for **native Apple IKEv2** (not SSTP Connect, OpenVPN or a third-party client). Your separate SSTP Connect instructions mention EAP-MSCHAPv2; we will not assume that authentication applies to IKEv2.

Please confirm:
1. Does current native iOS IKEv2 use EAP-MSCHAPv2? Apple DDM documents EAP-only authentication as EAP-MSCHAPv2 when ExtendedAuth is enabled. Please explicitly confirm or deny support for this method.
2. Exact VPN username format: hide.me username, account name, email or other?
3. Exact required IKEv2 LocalIdentifier? Is it the username, blank, or a fixed value?
4. Exact RemoteIdentifier and Netherlands server FQDN.
5. Is native Apple IKEv2 supported without your app?
6. Is Apple DDM Always-On with EAP-MSCHAPv2 credential asset supported?
7. Supported IKE/Child SA encryption, integrity, DH/PFS proposals.
8. IPv6 behavior: tunneled or blocked?
9. DNS resolvers and confirmation that all DNS queries use the tunnel.
10. MOBIKE and Wi-Fi/cellular transition behavior.
11. Concurrent/reconnected tunnel session limits.
12. Written technical support statement/documentation.\n13. If EAP-MSCHAPv2 is not supported for native IKEv2, what exact username/password authentication method does the Apple built-in IKEv2 client use?

Do not send credentials by email. We will not deploy until all endpoint and authentication values are confirmed and a spare-device fail-closed test passes.

Official guide: https://hide.me/en/help/setup-ios-ikev2/
