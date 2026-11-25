# Technical findings — 25 Nov 2026 (verification update)

## Apple
- DDM declaration: `com.apple.configuration.network.vpn.always-on`.
- Apple documents Always-On VPN for iOS 27+, including unsupervised Device Enrollment; User Enrollment is not supported.
- Embedded IKEv2 supports Cellular and Wi-Fi interfaces and has `UIToggleEnabled=false`.
- IKEv2 requires HostName, LocalIdentifier, RemoteIdentifier and Authentication.
- EAP-only uses `Authentication.Method=None` and `ExtendedAuth.Enabled=true`; Apple's schema documents the EAP-MSCHAPv2 behavior and a username/password credential asset.
- iOS 27 IKEv2 supports NetworkRouting / IncludeAllNetworks. Apple documents unavoidable network-control and captive-portal exceptions.

## SimpleMDM — updated official evidence
- SimpleMDM's 29 Oct 2026 release notes explicitly announce custom DDM asset types, including credential assets, and references from custom configuration declarations by payload UUID.
- The Custom Declarations help article confirms creation of custom configuration declarations through the admin UI and API, plus assignment to devices. It warns that incorrect custom declarations can leave a device in a bad state and may require re-enrollment.
- The API reference documents asset declaration types beginning with `com.apple.asset.`, payload updates, download, and device assignment/unassignment.
- SimpleMDM's DDM article says device status reports are logged when received.
- These sources establish asset-declaration primitives and custom DDM delivery. They do NOT yet prove this exact nested Always-On IKEv2 declaration, secure credential asset DataURL hosting/retrieval, asset dependency ordering, or end-to-end activation on the selected unsupervised Device Enrollment flow.
- Required support confirmation remains open for those specific items, plus least-privilege restrictions on destructive actions.

## hide.me
- Official native iOS guide (last modified 24 Mar 2026): use the alternative server address from the member area, Remote ID `hide.me`, and hide.me account/password. The guide does not specify LocalIdentifier, EAP method, DNS, IPv6, or DDM Always-On compatibility.
- A separate hide.me SSTP Connect guide refers to a hide.me VPN username (not email) and EAP-MSCHAPv2, but this is for SSTP Connect, NOT native IKEv2. Do not transfer those settings to IKEv2.
- No authoritative/current provider confirmation of IKEv2 LocalIdentifier, EAP mode, DNS, IPv6, MOBIKE, or crypto proposals has been received.

## Status
- Apple platform design: documented.
- SimpleMDM custom DDM and credential-asset primitives: documented.
- SimpleMDM end-to-end Always-On IKEv2 + secure credential delivery: unconfirmed.
- hide.me native iOS IKEv2 setup: documented at a basic level.
- hide.me exact IKEv2 authentication and network behavior: unconfirmed.
- No live provider, MDM tenant, or iPhone test has run.

## Sources
- https://developer.apple.com/documentation/devicemanagement/networkvpnalwayson
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2authenticationobject
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2authentication_extendedauthobject
- https://support.apple.com/guide/deployment/always-on-vpn-declarative-configuration-dep00e2509ce/web
- https://simplemdm.pdq.com/hc/en-us/articles/12599370486043-Release-Notes
- https://simplemdm.pdq.com/hc/en-us/articles/41221699027227-Custom-Declarations
- https://simplemdm.pdq.com/hc/en-us/articles/19355848135707-Declarative-Device-Management-DDM
- https://api.simplemdm.com/v1
- https://hide.me/en/help/setup-ios-ikev2/
- https://hide.me/en/help/how-to-connect-via-sstp-connect-on-ios/
