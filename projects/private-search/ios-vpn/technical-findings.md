# Technical findings — 25 Nov 2026

## Apple
- DDM declaration: `com.apple.configuration.network.vpn.always-on`.
- Supported for iOS Device Enrollment; not User Enrollment.
- Embedded IKEv2 supports Cellular and Wi-Fi interfaces and has `UIToggleEnabled=false`.
- IKEv2 requires HostName, LocalIdentifier, RemoteIdentifier and Authentication.
- EAP-only uses `Authentication.Method=None` and `ExtendedAuth.Enabled=true`; Apple says this implies EAP-MSCHAPv2 and requires a username/password credential asset.
- iOS 27 IKEv2 supports NetworkRouting / IncludeAllNetworks. Apple documents unavoidable network-control and captive portal exceptions.

## SimpleMDM
Official API reference documents custom declarations, asset declarations with types beginning `com.apple.asset.`, payload UUID references, declaration download and device assignment. This proves DDM building blocks, not end-to-end support for this exact VPN.

## hide.me
Official native iOS guide: use alternate server address from member area, Remote ID `hide.me`, and hide.me account/password. It does not publicly specify LocalIdentifier, EAP, DNS, IPv6 or DDM Always-On. Historical community traces suggest EAP-MSCHAPv2 was requested by one endpoint but are not authoritative/current confirmation.

## Status
Apple platform design: documented. SimpleMDM DDM primitives: documented. hide.me native IKEv2: documented. Full hide.me + DDM Always-On + credential asset: unconfirmed. No live provider, MDM or iPhone test has run.

## Sources
- https://developer.apple.com/documentation/devicemanagement/networkvpnalwayson
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2authenticationobject
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2authentication_extendedauthobject
- https://api.simplemdm.com/v1
- https://hide.me/en/help/setup-ios-ikev2/
