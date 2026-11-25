# DDM declaration and credential delivery plan — PRIVATE SEARCH

Status: DESIGN / STATIC VALIDATION ONLY. Nothing in this document has been deployed. All example identifiers, URLs, usernames, passwords and endpoints are placeholders.

## 1. Declaration architecture

### Configuration declaration
- Declaration type: `com.apple.configuration.network.vpn.always-on`
- Payload: body in `always-on.payload.template.json`
- Always-On payload contains one tunnel entry:
  - `ProtocolType: IKEv2`
  - `Interfaces: Cellular, WiFi`
  - embedded `IKEV2` dictionary
- `UIToggleEnabled: false`
- Full tunnel intent: `NetworkRouting.IncludeAllNetworks: true`
- Keep all optional exception flags false unless a test demonstrates a documented operational requirement.

### Credential asset declaration
- Declaration type: `com.apple.asset.credential.userpassword`
- Payload body shape:
```json
{
  "Reference": {
    "DataURL": "https://TEST_VARIABLE_MDM_HOSTED_ASSET_URL",
    "ContentType": "application/json"
  },
  "Authentication": {
    "Type": "MDM"
  }
}
```
- The referenced HTTPS response must be an Apple `com.apple.credential.usernameandpassword` JSON document with `UserName` and optional `Password` keys. Values are runtime secrets and must never be committed.
- Do not commit credential values, generated URL tokens, or actual asset response bodies.
- Obtain the asset declaration's `payload_uuid` from SimpleMDM and reference that exact UUID from `Authentication.ExtendedAuth.CredentialsAssetReference`.
- SimpleMDM API accepts declaration type, payload, and returns a payload UUID; API-level support is documented. Hosting and fetch behavior still require pilot verification.

## 2. Authentication gate

Apple documents:
- `Authentication.Method = None`
- `Authentication.ExtendedAuth.Enabled = true`
- `Authentication.ExtendedAuth.CredentialsAssetReference = <credential asset payload_uuid>`

This means EAP-only with EAP-MSCHAPv2. hide.me's public native iOS IKEv2 guide does not specify this EAP method. Treat as TEST HYPOTHESIS, not confirmed compatibility. SSTP Connect instructions are not evidence for native IKEv2.

## 3. Safe deployment sequence on iPhone 15 Pro only

1. Verify backup, recovery access, iOS 27+, Device Enrollment and device identity.
2. Enroll with SimpleMDM using the agreed Device Enrollment method.
3. Verify MDM check-in, device identity certificate, status reporting, and recovery path before VPN declarations.
4. Create the credential asset declaration first, using a test credential only if hide.me provides a safe test account or the owner authorizes use of the actual account at deployment time.
5. Confirm SimpleMDM returns a payload UUID. Confirm declaration is available to the test device and the credential asset fetch is successful without exposing response content in logs.
6. Create/assign the Always-On declaration to the pilot device only.
7. Inspect DDM status reports and logs. If declaration activation or asset retrieval fails, remove the test declaration and recover before iterating.
8. Run authentication, DNS, IPv4/IPv6, network transition, fail-closed, reboot, credential rotation and unenrollment tests.
9. Only after evidence is collected may CRITIC and GUARDIAN review the complete release candidate.

## 4. Explicit unresolved items
- hide.me native IKEv2 EAP-MSCHAPv2 support and exact username format.
- hide.me LocalIdentifier and Netherlands endpoint FQDN.
- SimpleMDM-hosted DataURL format and whether its asset API automatically serves the required credential response.
- Credential asset dependency ordering and device status visibility.
- Full tunnel and fail-closed behavior under real iOS 27.2.1 pilot conditions.

## 5. Safety controls
- No declaration assignment to the iPhone 17 Pro.
- No guessed endpoint or LocalIdentifier.
- No secrets in GitHub.
- No simultaneous first-time activation of multiple unknown declarations.
- No release with any critical test NOT TESTED or FAIL.
- SimpleMDM warns malformed custom declarations can leave a device in a bad state and may require re-enrollment; keep a tested recovery path before activation.

## References
- Apple Always-On DDM: https://developer.apple.com/documentation/devicemanagement/networkvpnalwayson
- Apple IKEv2 DDM: https://developer.apple.com/documentation/devicemanagement/networkvpnikev2
- Apple EAP: https://developer.apple.com/documentation/devicemanagement/networkvpnikev2authentication_extendedauthobject
- Apple username/password asset: https://developer.apple.com/documentation/devicemanagement/assetcredentialusernameandpassword
- Apple DDM asset fetch: https://developer.apple.com/documentation/devicemanagement/integrating-declarative-management
- SimpleMDM custom declarations: https://api.simplemdm.com/v1
- SimpleMDM warning: https://simplemdm.pdq.com/hc/en-us/articles/41221699027227-Custom-Declarations
- hide.me native IKEv2: https://hide.me/en/help/setup-ios-ikev2/


## 6. Apple source schema cross-check (25 Nov 2026)
The declaration and credential schema was checked against Apple's public `apple/device-management` source repository:
- `declarative/declarations/configurations/network.vpn.always-on.yaml`
- `declarative/declarations/configurations/network.vpn.ikev2.yaml`
- `declarative/declarations/assets/credential.userpassword.yaml`
- `declarative/declarations/assets/credentials/usernameandpassword.yaml`

This confirms:
- Always-On embeds the IKEv2 dictionary inside `TunnelConfigurations`; its DDM type is `com.apple.configuration.network.vpn.always-on`.
- The credential asset's `Authentication` dictionary is a sibling of `Reference`, not a child of it.
- The fetched credential JSON uses `UserName` and optional `Password`.
- The nested `ExtendedAuth.CredentialsAssetReference` requires the credential asset and implies EAP-MSCHAPv2.
- `NetworkRouting.IncludeAllNetworks=true` routes all traffic with Apple-documented system exceptions; explicit false values for APNs, cellular services, device communication and local-network exclusions request that those otherwise-excludable categories remain in the tunnel where Apple permits.
