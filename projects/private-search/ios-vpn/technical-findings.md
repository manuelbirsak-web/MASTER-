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
