# Technical findings — 25 Nov 2026 (execution update v4.7)

## Confirmed platform and implementation facts
- Apple iOS/iPadOS 27+ supports IKEv2 VPN through DDM Always-On; supervision is not required for Device Enrollment or Automated Device Enrollment.
- The Always-On declaration uses `com.apple.configuration.network.vpn.always-on`; the Apple example includes IKEv2 tunnel configuration, `UIToggleEnabled=false`, and required HostName, LocalIdentifier and RemoteIdentifier fields.
- Apple documents EAP-only authentication as `Authentication.Method=None` with ExtendedAuth enabled. A credentials asset reference is required when EAP is enabled. Do not treat this as proof that hide.me accepts the selected EAP method.
- Apple's DDM asset model uses a DataURL hosted by the MDM service; the device fetches it over TLS with its device identity certificate and validates the management service trust. This is the technical basis to test secure credential delivery.
- SimpleMDM release notes dated 29 Oct 2026 confirm custom DDM asset types, including credential assets, referenced by payload UUID. SimpleMDM documents custom declarations and DDM status reports.
- These platform primitives support continued implementation and test preparation. They do not prove end-to-end compatibility for this exact nested Always-On IKEv2 configuration.

## hide.me documented values and unknowns
- Official native iOS IKEv2 guide (last modified 24 Mar 2026): use the alternative server address from the member area, Remote ID `hide.me`, and hide.me account/password.
- The guide does not publish LocalIdentifier, exact EAP method, DNS, IPv6, MOBIKE or crypto proposal values, and does not certify DDM Always-On.
- Separate SSTP Connect EAP-MSCHAPv2 settings must not be assumed to apply to native IKEv2.
- Build/test approach: treat the member-area server FQDN and LocalIdentifier as controlled test variables. Record candidate source and result; never silently promote an unverified guess into a production value.

## SimpleMDM implementation unknowns
- Exact acceptance of the nested Apple Always-On IKEv2 declaration.
- Credential asset declaration shape and secure asset delivery through SimpleMDM.
- Asset dependency ordering and status/error visibility for this configuration.
- These are test hypotheses, not build blockers. Validate on a spare iPhone and iterate.

## Current project evidence
- SimpleMDM ticket 760357 was submitted; latest recorded mailbox check found no substantive reply.
- hide.me email request was sent; automated receipt reference LNGV40-EYGM9W confirms receipt only.
- No VPN configuration has been deployed to a device and no runtime test has been performed yet.
- Existing template is a test template with explicit variable placeholders, not a deployable production payload.
- Technical BLOCK status: none proven.
- Release status: NO-GO until all 18 critical tests, recovery, CRITIC and GUARDIAN pass.

## Sources
- https://support.apple.com/en-euro/guide/deployment/depdeca2fabe/1/web/1.0
- https://developer.apple.com/documentation/devicemanagement/networkvpnalwayson
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2authenticationobject
- https://developer.apple.com/documentation/devicemanagement/integrating-declarative-management
- https://simplemdm.pdq.com/hc/en-us/articles/12599370486043-Release-Notes
- https://simplemdm.pdq.com/hc/en-us/articles/19355848135707-Declarative-Device-Management-DDM
- https://api.simplemdm.com/v1
- https://hide.me/en/help/setup-ios-ikev2/


## Additional schema verification — 25 Nov 2026 (Apple DDM source review)

### Always-On and IKEv2 declaration structure
- Apple defines the Always-On configuration type as `com.apple.configuration.network.vpn.always-on`.
- The Always-On declaration payload contains `VisibleName`, `UIToggleEnabled`, and `TunnelConfigurations`. Each IKEv2 tunnel entry embeds an `IKEV2` dictionary with `HostName`, `LocalIdentifier`, `RemoteIdentifier`, and `Authentication`. This matches the structural approach in `always-on.payload.template.json`; the file is a payload body, not the complete DDM declaration envelope.
- Apple separately documents `com.apple.configuration.network.vpn.ikev2` for standalone IKEv2 declarations. Do not replace the embedded IKEV2 dictionary inside the Always-On tunnel element with a second standalone declaration without a deliberate architecture change.
- Apple confirms Device Enrollment is an allowed channel for both Always-On and IKEv2; User Enrollment is not. The Always-On declaration applies singly.

### Authentication implication — critical compatibility question
- Apple explicitly states that `Authentication.Method = None` plus `ExtendedAuth.Enabled = true` enables EAP-only authentication.
- Apple explicitly states that setting `ExtendedAuth.Enabled = true` requires a credential asset and implies EAP-MSCHAPv2.
- Therefore the current username/password test path is specifically an EAP-MSCHAPv2 path. This is an Apple platform fact, not proof that hide.me accepts EAP-MSCHAPv2 for its native Apple IKEv2 service.
- hide.me's native iOS IKEv2 guide lists account/password, server from the member area, and Remote ID `hide.me`, but does not name EAP-MSCHAPv2. Its separate SSTP Connect guide does name MSCHAPv2, but that is a different protocol/client and cannot establish IKEv2 compatibility.
- Decision: retain EAP-MSCHAPv2 only as an explicit test hypothesis; do not label it provider-confirmed or production-ready. If hide.me native IKEv2 rejects it, test only provider-documented alternatives; do not silently switch to a legacy VPN protocol or app.

### Credential asset delivery model
- Apple defines `com.apple.asset.credential.userpassword` with a required `Payload.Reference.DataURL` beginning with HTTPS. The referenced content must be a JSON document representing `com.apple.credential.usernameandpassword`, with media type `application/json`.
- The asset reference supports optional `ContentType`, `Size`, and `Hash-SHA-256` integrity metadata. The asset Authentication type may be `MDM` or `None`; absent Authentication defaults to MDM. Under MDM authentication, the device fetch uses MDM semantics and device identity.
- SimpleMDM's API supports custom declaration asset types and referencing an asset from another declaration by the asset declaration's `payload_uuid`. This confirms API-level asset declaration primitives, but not the exact SimpleMDM-hosted DataURL behavior, payload body acceptance, fetch authorization, or dependency activation sequence for this VPN.
- Never put the username/password JSON or its URL token into Git. The URL and secret delivery must be handled as secret-bearing runtime configuration.

### Operational hazard
- SimpleMDM explicitly warns that malformed custom declarations can leave a device in a bad state and may require re-enrollment. The pilot therefore requires a staged declaration rollout, documented recovery route, and no production-device assignment.

### Sources reviewed
- https://developer.apple.com/documentation/devicemanagement/networkvpnalwayson
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2authenticationobject
- https://developer.apple.com/documentation/devicemanagement/networkvpnikev2authentication_extendedauthobject
- https://developer.apple.com/documentation/devicemanagement/assetcredentialusernameandpassword
- https://developer.apple.com/documentation/devicemanagement/assetcredentialusernameandpasswordreferenceobject
- https://developer.apple.com/documentation/devicemanagement/integrating-declarative-management
- https://api.simplemdm.com/v1
- https://simplemdm.pdq.com/hc/en-us/articles/41221699027227-Custom-Declarations
- https://hide.me/en/help/setup-ios-ikev2/
- https://hide.me/en/help/how-to-connect-via-sstp-connect-on-ios/
