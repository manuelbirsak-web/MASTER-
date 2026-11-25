# SimpleMDM technical request

**Subject:** iOS 27 Device Enrollment — Always-On DDM IKEv2 + credential asset

The owner accepts personal Device Enrollment and broader MDM permissions, including possible remote erase. Enrollment is Enroll by Link Device Enrollment, not User Enrollment, unsupervised and owner-removable. No VPN app will be installed.

Please confirm:
1. Can you publish `com.apple.configuration.network.vpn.always-on` to iOS 27 Device Enrollment (unsupervised)?
2. Do you pass nested `TunnelConfigurations` / IKEv2 payload fields including EAP-only credentials and `NetworkRouting.IncludeAllNetworks=true`?
3. Can `com.apple.asset.credential.userpassword` be created and referenced by payload UUID?
4. Who hosts the credential asset `Reference.DataURL`? Is delivery device-authenticated over HTTPS, or must the customer host it?
5. If customer-hosted, what authorization and token lifecycle are supported?
6. Is asset dependency ordering guaranteed before Always-On activation?
7. Are DDM status, asset fetch and VPN activation errors visible in console/API?
8. Can destructive actions (especially remote erase) be restricted by role/API key?
9. Can we use a dedicated least-privilege tenant/account for a spare-device pilot?
10. Is this exact combination supported or best-effort custom DDM?

Please provide limitations and rollback steps. We will use a spare iPhone first and will not deploy to the primary phone until all critical tests pass.

API reference: https://api.simplemdm.com/v1
