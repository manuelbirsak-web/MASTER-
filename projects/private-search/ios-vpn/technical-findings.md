# Technical findings — 25 Nov 2026 (verification update v4.2)

## Apple
- Apple iOS IKEv2 DDM is supported on iOS/iPadOS 27+, requires no supervision, and supports Device Enrollment and Automated Device Enrollment. This aligns with the selected unsupervised Device Enrollment route.
- DDM declaration: `com.apple.configuration.network.vpn.always-on`.
- Apple Always-On supports Device Enrollment; User Enrollment is not supported.
- Embedded IKEv2 supports Cellular and Wi-Fi interfaces and `UIToggleEnabled=false`.
- IKEv2 requires HostName, LocalIdentifier, RemoteIdentifier and Authentication.
- EAP-only uses `Authentication.Method=None` and `ExtendedAuth.Enabled=true`; Apple documents EAP-MSCHAPv2 behavior and requires a username/password credential asset reference.
- iOS 27 IKEv2 supports NetworkRouting / IncludeAllNetworks. Apple documents unavoidable network-control and captive portal exceptions; full tunnel is not literally every packet.

## SimpleMDM
- Release notes dated 29 Oct 2026 explicitly announce custom DDM asset types, including credentials, referenced from custom configuration declarations by payload UUID.
- API docs confirm asset declaration types beginning `com.apple.asset.`, create/update/download, and device assignment/unassignment.
- DDM status reports are logged when received; status reports may be partial and event-triggered.
- This establishes DDM and credential-asset primitives, not end-to-end support for this exact nested Always-On IKEv2 declaration.
- Secure credential DataURL hosting/retrieval, asset dependency ordering, exact nested IKEv2 pass-through and support coverage remain unconfirmed.
- A malformed custom declaration may cause device issues; use only a spare iPhone with a documented recovery path.

## hide.me
- Official native iOS guide (last modified 24 Mar 2026): use alternative server address from member area, Remote ID `hide.me`, and hide.me account/password.
- The guide does not specify LocalIdentifier, IKEv2 EAP method, DNS, IPv6, MOBIKE, crypto proposals or DDM Always-On compatibility.
- A separate SSTP Connect guide's EAP-MSCHAPv2 / username details apply to SSTP Connect, not native IKEv2. Do not transfer those values.
- No authoritative/current provider confirmation has been received.

## Support route inspection
- SimpleMDM public request form: Technical team; SimpleMDM product; required full name, email, subject, description. No login was requested during inspection.
- hide.me public support form: Technical category; required email and problem description. No login was requested during inspection.
- Forms were inspected only. Neither ticket was submitted; no ticket IDs or replies exist.

## Status
- Apple iOS 27 Device Enrollment / IKEv2 platform capability: documented.
- SimpleMDM custom DDM and credential asset primitives: documented.
- SimpleMDM end-to-end Always-On IKEv2 + secure credential delivery: unconfirmed.
- hide.me native iOS IKEv2 basic setup: documented.
- hide.me exact IKEv2 authentication and network behavior: unconfirmed.
- No live provider auth, MDM deployment or iPhone runtime test has run.

## Sources
- https://support.apple.com/en-mide/guide/deployment/depdeca2fabe/web
- https://developer.apple.com/documentation/devicemanagement/networkvpnalwayson
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2authenticationobject
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2authentication_extendedauthobject
- https://developer.apple.com/documentation/devicemanagement/vpn/ikev2-data.dictionary
- https://simplemdm.pdq.com/hc/en-us/articles/12599370486043-Release-Notes
- https://simplemdm.pdq.com/hc/en-us/articles/19355848135707-Declarative-Device-Management-DDM
- https://api.simplemdm.com/v1
- https://hide.me/en/help/setup-ios-ikev2/
- https://hide.me/en/help/
- https://simplemdm.pdq.com/hc/en-us/requests/new
