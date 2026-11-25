# SimpleMDM technical request

**Subject:** iOS 27 Device Enrollment — Always-On DDM IKEv2 + credential asset delivery

The owner accepts personal Device Enrollment and broader MDM permissions, including possible remote erase. Enrollment is Enroll by Link Device Enrollment, not User Enrollment, unsupervised and owner-removable. No VPN app will be installed.

We reviewed your 29 Oct 2026 release notes and API documentation confirming custom DDM asset declarations, including credential assets, and payload-UUID references. We need confirmation of the exact end-to-end behavior for this configuration:

1. Can you publish `com.apple.configuration.network.vpn.always-on` to iOS 27 Device Enrollment (unsupervised), using `TunnelConfigurations` with embedded IKEv2?
2. Do you support all required nested IKEv2 fields, including EAP-only credentials and `NetworkRouting.IncludeAllNetworks=true`?
3. Can `com.apple.asset.credential.userpassword` be created and referenced by payload UUID for this exact configuration?
4. Who hosts the credential asset `Reference.DataURL`? Is delivery device-authenticated over HTTPS, or must the customer host it?
5. If customer-hosted, what authorization mechanism, token lifecycle, TLS requirements and URL reachability constraints apply?
6. Is asset dependency ordering guaranteed before the Always-On configuration activates? What happens if the asset fetch fails or credentials expire?
7. Are declaration activation, asset-fetch and VPN negotiation errors visible in the console/API, and can the relevant device status reports be exported?
8. Can destructive actions (especially remote erase) be restricted by role/API key, and can a dedicated least-privilege admin be used for the pilot?
9. Can we use a dedicated least-privilege tenant/account for a spare-device pilot?
10. Is this exact combination officially supported or considered best-effort custom DDM? Please identify unsupported fields and limitations.
11. Please provide tested rollback and recovery steps if a malformed declaration prevents normal device connectivity or requires re-enrollment.

We will use a spare iPhone first and will not deploy to the primary phone until all critical tests pass.

References:
- https://simplemdm.pdq.com/hc/en-us/articles/12599370486043-Release-Notes
- https://simplemdm.pdq.com/hc/en-us/articles/41221699027227-Custom-Declarations
- https://api.simplemdm.com/v1
