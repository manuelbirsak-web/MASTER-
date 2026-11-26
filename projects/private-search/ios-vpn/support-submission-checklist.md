# Support submission checklist — PRIVATE SEARCH v4.6

## Mailbox check — 2026-11-25 18:33 Europe/Amsterdam

Outlook searches were run for hide.me, the exact request subject, native IKEv2, Always-On VPN, DDM, credential assets, SimpleMDM, and ticket 760357, including sender-filter searches for hide.me support and likely SimpleMDM/PDQ support addresses. The only new provider-originated response found was the hide.me automated acknowledgement below. The outbound hide.me message copies were excluded from response status.

### SimpleMDM
- Status: SUBMITTED — NO REPLY FOUND IN THIS MAILBOX CHECK
- Team: Technical
- Ticket number: **760357**
- Subject: Technical confirmation required: iOS 27 Always-On IKEv2 DDM with credential assets
- Submission evidence: page displayed "Nice. Ticket submitted!"
- Mailbox search: no relevant reply found by ticket number, SimpleMDM, IKEv2, DDM, Always-On VPN, credential terms, or searched sender filters.
- Technical confirmations: NONE RECEIVED in this check.

### hide.me — web ticket
- Status: NOT SUBMITTED — CAPTCHA BLOCKED
- URL: https://hide.me/en/help/
- Submission attempt returned: "Security verification failed. Please try again."
- No web-form ticket ID. Do not bypass Google reCAPTCHA.

### hide.me — email
- Status: SENT; AUTOMATED RECEIPT CONFIRMED
- Recipient: support@hide.me
- Subject: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN
- Sender of acknowledgement: hide.me Support <support@hide.zendesk.com>
- Acknowledgement received: **2026-11-25 17:11:05 UTC (18:11:05 Europe/Amsterdam)**
- Support reference/ticket ID in acknowledgement footer: **LNGV40-EYGM9W**
- Exact acknowledgement: "Your request has been received and is being reviewed by our support staff. To add additional comments, reply to this email."
- Interpretation: confirms receipt and that the request is under review only. It contains NO technical answer or compatibility confirmation.
- Technical questionnaire covers native IKEv2 authentication, username, LocalIdentifier, RemoteIdentifier, Netherlands endpoint, official native support, DDM Always-On compatibility, crypto proposals, IPv6, DNS, MOBIKE, session limits, and unsupported/untested elements.
- No VPN password, API key, tenant secret, or device identifier included.

## Authorization
The project owner explicitly approved sending the hide.me support request by email. The email was sent and its automated receipt was found in Outlook.

## Technical disposition
- hide.me: receipt confirmed; all technical questions remain unanswered.
- SimpleMDM: ticket submission confirmed; no reply found in this mailbox check; all technical questions remain unanswered.
- No VPN configuration changed.
- No device enrollment or runtime tests performed.
- Release remains BLOCKED.

## Evidence and follow-up
Record every provider response with sender, timestamp, ticket/reference ID, exact technical claims, evidence links, unanswered questions, follow-up and disposition. Distinguish automated receipt from substantive engineering confirmation.

Release remains BLOCKED until both vendor confirmations are received and validated, the spare-device pilot and all critical tests pass, and independent CRITIC and GUARDIAN pass.


## Subsequent mailbox check — 2026-11-25 19:21 Europe/Amsterdam

- Searched Outlook for the exact hide.me reference **LNGV40-EYGM9W**, hide.me/native Apple IKEv2/DDM Always-On VPN terms, SimpleMDM, ticket **760357**, DDM, credential assets, and PDQ.
- Reviewed the 50 most recent Inbox messages. No new provider reply appeared after the previously recorded hide.me acknowledgement.
- Re-fetched the hide.me acknowledgement: sender **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05 UTC / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. Its content remains receipt-only: request received and under review; no technical answers.
- SimpleMDM: no mailbox result for SimpleMDM or ticket 760357 in this check; no new technical response identified.
- Outbound copies of the hide.me request were not counted as provider replies.
- No new technical confirmations, ticket changes, or evidence affecting release eligibility.
- No VPN configuration changed; no device enrollment or runtime tests performed.
- Release remains BLOCKED; critical tests remain 0/18; CRITIC and GUARDIAN remain unrun.


## Execution policy update — 2026-11-25 (supersedes earlier release wording)

The historical mailbox entries above remain evidence of what was received at those times. Their earlier statement that vendor confirmation is a prerequisite for release is superseded by the approved BUILD FIRST / trial-and-error policy.

- Vendor responses are a parallel evidence channel; absence of a reply does not stop build, deployment to a spare test device, debugging or iterative testing.
- Do not change the recorded facts: SimpleMDM ticket 760357 was submitted; hide.me reference LNGV40-EYGM9W is an automated receipt only.
- Continue safe implementation using official documentation and explicit test variables. Do not guess production credentials, server endpoints or authentication values.
- A technical BLOCK requires reproducible evidence that a mandatory capability is impossible and no viable supported workaround exists.
- Release remains NO-GO until all 18 critical tests, recovery, CRITIC and GUARDIAN pass. This is a release gate, not a reason to stop the build.


## SimpleMDM response — 2026-11-25 (owner-provided screenshot)

- Status: SUBSTANTIVE SUPPORT RESPONSE RECEIVED — NOT A TECHNICAL COMPATIBILITY CONFIRMATION.
- Sender: **Vi Zzyzx (SimpleMDM Support)**.
- Ticket: **760357** (subject prefix: [PDQ.com Solutions] Re: 760357).
- Timestamp shown: **Nov 25, 2026, 10:15 AM MST** (18:15 Europe/Amsterdam, assuming MST UTC−7).
- Exact statements visible in the screenshot:
  - “SimpleMDM and other Apple device management platforms are intended for use with organizationally owned devices, not personal devices.”
  - SimpleMDM recommends reviewing Apple's Device Management specifications for feature-specific details and says many features will not function on unsupervised devices.
  - For VPN-software-specific questions, contact the VPN vendor to determine what it supports.
- Evidence source: screenshot supplied by project owner in ChatGPT on 2026-11-25. The full original Outlook message has not yet been retrieved directly from the mailbox; screenshot is the currently inspected evidence.
- Technical interpretation:
  - SimpleMDM is explicitly warning that personal-device management is outside its intended use case. This is a significant product-support / suitability warning for the selected personal Device Enrollment design.
  - The reply does **not** explicitly state that personal Device Enrollment is technically impossible, nor does it identify which exact DDM Always-On / IKEv2 features fail on unsupervised iOS 27 devices.
  - The reply does **not** answer whether SimpleMDM can publish the required custom DDM declarations, create and deliver the credential asset, enforce dependency ordering, or expose relevant errors/status.
  - It does **not** confirm or deny the exact DDM Always-On IKEv2 configuration.
  - VPN protocol compatibility is referred to hide.me; no IKEv2 settings are supplied.
- Disposition: mark SimpleMDM personal-device suitability as **UNCONFIRMED / HIGH RISK**. Do not reinterpret this as a proven hard technical impossibility. Continue evidence-led implementation on a spare test device only, consistent with BUILD FIRST policy. No primary-device enrollment.
- Follow-up required: ask SimpleMDM to clarify whether personal Device Enrollment on an unsupervised iOS 27 device is supported or merely discouraged; whether this exact DDM declaration/credential asset workflow is supported; and which limitations apply to Always-On VPN specifically.


## Mailbox audit — 2026-11-25 20:47:39 Europe/Amsterdam

- Compared current Outlook results with the previously recorded hide.me acknowledgement **LNGV40-EYGM9W** and SimpleMDM ticket **760357**.
- Reviewed the 48 messages returned by the latest-message query (newest received **2026-11-25 18:30:38 UTC / 19:30:38 Europe/Amsterdam**) and ran targeted searches for: `hide.me`, `LNGV40-EYGM9W`, `760357`, `SimpleMDM`, `PDQ.com`, `Your ticket has been updated`, `Vi Zzyzx`, `Always-On`, `credential assets`, `native Apple iOS IKEv2`, and `Device Enrollment`.
- No new provider-originated response was found. The only hide.me result is the previously recorded automated acknowledgement received **2026-11-25 17:11:05 UTC / 18:11:05 Europe/Amsterdam** from **hide.me Support <support@hide.zendesk.com>**, reference **LNGV40-EYGM9W**. It confirms receipt/review only; no technical statement was added.
- Searches for SimpleMDM, ticket 760357, PDQ.com, the ticket-update subject, and sender name Vi Zzyzx returned no new mail results. The earlier owner-provided screenshot response from Vi Zzyzx remains recorded above as existing evidence; it was not re-counted as a newly retrieved Outlook message.
- Outbound copies of the hide.me request were excluded from provider-response status.
- Technical confirmations received in this run: **NONE**. No changes to the existing technical disposition.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.
- Release remains **NO-GO**; critical tests remain **0/18**; CRITIC and GUARDIAN remain unrun.


## Mailbox audit — 2026-11-25 21:57:22 Europe/Amsterdam

- Compared current Outlook results with the previously recorded hide.me reference **LNGV40-EYGM9W** and SimpleMDM ticket **760357**, including the existing owner-provided SimpleMDM screenshot evidence from Vi Zzyzx.
- Reviewed the 50 most recently received Outlook messages. The newest overall message was received **2026-11-25 20:33:52 UTC / 21:33:52 Europe/Amsterdam**; these recent messages included GitHub workflow notifications and unrelated mail, not new vendor responses.
- Ran targeted searches for: SimpleMDM, 760357, LNGV40-EYGM9W, native iOS IKEv2, Always-On VPN, credential assets, PDQ.com, Vi Zzyzx, Your ticket has been updated, organizationally owned devices, Device Management specifications, plus sender/date filters for support@hide.zendesk.com, hide.me, and support@simplemdm.com.
- hide.me: the only provider-originated result remains the previously recorded automated acknowledgement from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05 UTC / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. It confirms only receipt and that support is reviewing the request. No technical answer or new statement was found.
- SimpleMDM: no new Outlook message found for ticket **760357**, sender/name **Vi Zzyzx**, PDQ.com ticket-update subject, or the searched technical terms. The earlier screenshot from Vi Zzyzx remains existing evidence only and was not counted as a new mailbox response.
- Outbound copies of the hide.me request were excluded from provider-response status.
- New provider replies: **0**. New technical confirmations: **0**. Open questions remain unchanged: native IKEv2 authentication/EAP method and identifiers; endpoint; DDM Always-On compatibility; credential asset handling; DNS/IPv6 behavior; network transitions and fail-closed behavior; SimpleMDM support for personal unsupervised Device Enrollment and the exact Always-On IKEv2 + credential asset workflow.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.
- Release remains **NO-GO**; critical tests remain **0/18**; CRITIC and GUARDIAN remain unrun.


## Mailbox audit — 2026-11-25 23:42 Europe/Amsterdam

- Compared current Outlook mailbox results with the previously recorded hide.me reference **LNGV40-EYGM9W** and SimpleMDM ticket **760357**, including the existing owner-provided SimpleMDM screenshot from Vi Zzyzx.
- Reviewed 100 most recent Outlook messages across two pages. The newest message was received **2026-11-25 21:47:27 UTC / 22:47:27 Europe/Amsterdam**. The messages covering the interval since the prior audit were unrelated GitHub workflow notifications and other mail; no hide.me or SimpleMDM response was present.
- Ran targeted Outlook searches for: LNGV40-EYGM9W, 760357, SimpleMDM, Vi Zzyzx, PDQ, PDQ.com Solutions, Your ticket has been updated, organizationally owned devices, personal devices, native Apple iOS, IKEv2, LocalIdentifier, EAP-MSCHAPv2, DDM credential, Device Enrollment Always-On, Always-On VPN, credential asset, plus sender filters from:support@hide.zendesk.com, from:support@simplemdm.com, and from:support@pdq.com.
- hide.me: the only provider-originated result remains the previously recorded automated acknowledgement, subject **Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN**, received **2026-11-25 17:11:05 UTC / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. The full message was re-fetched. Exact substantive text: “Your request has been received and is being reviewed by our support staff.” It confirms receipt and review only; it contains no technical confirmation.
- The two messages returned by searches for the hide.me request subject and IKEv2/Always-On terms are the previously sent outbound request copies (17:08:31Z and 17:10:50Z), not vendor responses. They were excluded from response status.
- SimpleMDM: no new Outlook message found for ticket **760357**, SimpleMDM, PDQ, PDQ.com Solutions, Vi Zzyzx, the ticket-update subject, or the searched technical terms. The previous owner-provided screenshot from Vi Zzyzx remains existing evidence only; it was not counted as a new mailbox response.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Existing technical disposition unchanged:
  - hide.me has not answered native IKEv2 authentication/EAP method, LocalIdentifier, server endpoint, DDM Always-On compatibility, DNS/IPv6 behavior, network transitions, or fail-closed behavior.
  - SimpleMDM has not clarified personal-device/unsupervised Device Enrollment suitability or confirmed the exact Always-On IKEv2 + credential asset declaration/delivery workflow.
  - The prior SimpleMDM screenshot warns that the product is intended for organizationally owned devices and that many features may not work on unsupervised devices; it does not prove technical impossibility.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.
- Release remains **NO-GO**; critical tests remain **0/18**; CRITIC and GUARDIAN remain unrun.


## Mailbox audit — 2026-11-26 00:16 Europe/Amsterdam

- Compared Outlook results with the prior recorded audit (2026-11-25 23:42 Europe/Amsterdam) and the existing hide.me reference LNGV40-EYGM9W / SimpleMDM ticket 760357.
- Reviewed the 144 most recent Outlook messages across three pages. The newest message in the mailbox snapshot remains 2026-11-25 21:47:27 UTC / 22:47:27 Europe/Amsterdam, identical to the newest message recorded in the previous audit. No newer message appeared in the retrieved mailbox snapshot.
- Ran targeted searches for LNGV40-EYGM9W, 760357, SimpleMDM, Vi Zzyzx, PDQ.com, Your ticket has been updated, Technical clarification required, native Apple iOS IKEv2, Always-On VPN, credential assets, LocalIdentifier, EAP-MSCHAPv2, Device Enrollment, and sender/date filters for hide.me, SimpleMDM and PDQ support.
- hide.me: sender-filter search returned only the already-recorded message Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN, from hide.me Support <support@hide.zendesk.com>, received 2026-11-25 17:11:05 UTC / 18:11:05 Europe/Amsterdam, reference LNGV40-EYGM9W. The full message was fetched again. Its only support statement is: “Your request has been received and is being reviewed by our support staff.” It confirms receipt/review only; it does not answer any technical question.
- Searches for hide.me and the exact request subject returned only the two previously sent outbound request copies (received 17:08:31Z and 17:10:50Z), not provider replies. They were excluded from response status.
- SimpleMDM: no new Outlook result for ticket 760357, SimpleMDM, Vi Zzyzx, PDQ.com, the ticket-update subject, or the technical project terms. Sender-filter searches for support@simplemdm.com and support@pdq.com returned no results. The earlier owner-provided screenshot from Vi Zzyzx remains existing evidence only; it is not a new Outlook message.
- New relevant provider replies: 0. New technical confirmations: 0.
- Existing unanswered items remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method, LocalIdentifier, server endpoint, DDM Always-On compatibility, credential/authentication specifics, DNS and IPv6 behavior, network transitions and fail-closed behavior.
  - SimpleMDM: personal-device/unsupervised Device Enrollment suitability, exact nested Always-On IKEv2 declaration acceptance, credential asset secure delivery/dependency behavior and relevant DDM error/status visibility.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.
- Release remains NO-GO; critical tests remain 0/18; CRITIC and GUARDIAN remain unrun.

## Mailbox audit — 2026-11-26 01:39 Europe/Amsterdam

- Compared the current Outlook results with the last recorded project audit (2026-11-26 00:16 Europe/Amsterdam) and the known hide.me reference LNGV40-EYGM9W, SimpleMDM ticket 760357, and existing owner-provided SimpleMDM screenshot evidence from Vi Zzyzx.
- Reviewed 185 most-recent Outlook messages across four result pages. The newest message in the returned snapshot was received 2026-11-25 21:47:27 UTC / 22:47:27 Europe/Amsterdam. The connector indicated older results remain available, but they predate the newest snapshot; targeted searches were also run across the mailbox for the relevant identifiers and technical terms.
- Date-filter searches for received>=2026-11-26, including combinations with hide.me, SimpleMDM, IKEv2 and 760357, returned 0 messages.
- Targeted searches included: hide.me, LNGV40-EYGM9W, 760357, SimpleMDM, PDQ, PDQ.com, Vi Zzyzx, Always-On, Always-On VPN, IKEv2, DDM, native Apple iOS, credential asset, LocalIdentifier, EAP-MSCHAPv2, Device Enrollment, unsupervised, and sender filters for support@hide.zendesk.com, support@simplemdm.com, and support@pdq.com.
- hide.me: the only provider-originated result remains the previously recorded automated acknowledgement, subject Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN, from hide.me Support <support@hide.zendesk.com>, received 2026-11-25 17:11:05 UTC / 18:11:05 Europe/Amsterdam, reference LNGV40-EYGM9W. The full message was fetched again during this audit. Exact support statement: “Your request has been received and is being reviewed by our support staff.” This confirms receipt and review only; no technical compatibility statement or answer is present.
- Searches for the hide.me request subject and native IKEv2/Always-On terms returned the two previously sent outbound request copies (17:08:31Z and 17:10:50Z); they were excluded from provider-response status.
- SimpleMDM: no new Outlook message found for ticket 760357, SimpleMDM, PDQ/PDQ.com, Vi Zzyzx, ticket-update wording, or the searched technical terms. The sender-filter searches for support@simplemdm.com and support@pdq.com returned no messages. The prior owner-provided screenshot from Vi Zzyzx remains existing evidence only and was not counted as a new Outlook response.
- New relevant provider replies: 0. New technical confirmations: 0.
- Existing unanswered questions remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method, LocalIdentifier, server endpoint, DDM Always-On compatibility, credential/authentication details, DNS and IPv6 behavior, network transitions, and fail-closed behavior.
  - SimpleMDM: personal-device/unsupervised Device Enrollment suitability; acceptance of the exact nested Always-On IKEv2 declaration; credential-asset secure delivery and dependency behavior; and DDM error/status visibility for this workflow.
- Release-gate impact: no change. Vendor replies remain a parallel evidence channel, not a prerequisite for build. Release remains NO-GO pending spare-device pilot, all 18 critical tests, proven recovery/unenrollment, and independent CRITIC + GUARDIAN.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 01:58 Europe/Amsterdam

- Compared this run with the prior recorded audit at 2026-11-26 01:39 Europe/Amsterdam and the known hide.me reference LNGV40-EYGM9W, SimpleMDM ticket 760357, and existing owner-provided screenshot from Vi Zzyzx.
- Reviewed the 50 most recent Outlook messages (one page), received between 2026-11-25 20:28:02Z and 2026-11-26 00:50:09Z. The newest items were unrelated promotional mail; no hide.me or SimpleMDM response appeared in this recent-message page.
- Ran 24 targeted searches covering hide.me, LNGV40-EYGM9W, 760357, SimpleMDM, Vi Zzyzx, PDQ, ticket-update wording, the exact hide.me and SimpleMDM request subjects, native Apple IKEv2, EAP-MSCHAPv2, DDM Always-On VPN, credential assets, Device Enrollment, unsupervised devices, personal/organizational device wording, and sender filters for support@hide.zendesk.com, support@simplemdm.com and support@pdq.com. Also ran date-filter searches for received>=2026-11-26 with hide.me and SimpleMDM.
- hide.me: sender-filter search returned the already-recorded acknowledgement only, subject **Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN**, from hide.me Support <support@hide.zendesk.com>, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. Its known content confirms receipt and that support is reviewing the request; no technical answer is included. Search results for hide.me / native Apple IKEv2 / Always-On terms also returned the two previously sent outbound request copies (17:08:31Z and 17:10:50Z); they were excluded from provider-response status.
- SimpleMDM: no new result for ticket 760357, SimpleMDM, Vi Zzyzx, PDQ, ticket-update wording, exact request subject, or the technical project terms. Sender filters for support@simplemdm.com and support@pdq.com returned no messages. The earlier owner-provided Vi Zzyzx screenshot remains existing evidence only, not a new Outlook reply.
- New relevant provider replies: **0**. New technical confirmations: **0**. Date-filter searches for 2026-11-26 returned 0 matches for both providers.
- Outstanding technical questions remain unchanged: hide.me has not confirmed native IKEv2 EAP/authentication method, username format, LocalIdentifier, Netherlands server FQDN, DDM Always-On compatibility, crypto proposals, IPv6/DNS handling, MOBIKE/network transitions, or fail-closed behavior. SimpleMDM has not confirmed personal-device/unsupervised Device Enrollment suitability, exact nested Always-On IKEv2 declaration support, secure credential-asset DataURL hosting/fetch and dependency ordering, error/status visibility, or recovery guarantees.
- Release-gate impact: **NO CHANGE**. Release remains **NO-GO**; critical tests **0/18**; spare-device pilot and recovery remain unverified; CRITIC and GUARDIAN remain unrun.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.



## Mailbox audit — 2026-11-26 03:05 Europe/Amsterdam

- Compared this run with the previous recorded audit at 2026-11-26 01:58 Europe/Amsterdam and the known hide.me reference **LNGV40-EYGM9W**, SimpleMDM ticket **760357**, and existing owner-provided screenshot evidence from Vi Zzyzx.
- Reviewed the 50 most recent Outlook messages, sorted newest first. The newest received message was **2026-11-26 00:50:09Z / 01:50:09 Europe/Amsterdam**, which predates the previous audit. No message newer than the previous audit appeared in this latest-message page.
- Ran 27 targeted searches covering received>=2026-11-26 with the known identifiers and project terms; hide.me, SimpleMDM, IKEv2, LNGV40-EYGM9W, 760357, Vi Zzyzx, exact request subjects, Always-On VPN, DDM credential assets, native iOS VPN, EAP-MSCHAPv2, personal/organizational device wording, and sender filters for support@hide.zendesk.com, support@simplemdm.com, and support@pdq.com.
- hide.me: sender-filter search returned the already-recorded acknowledgement only, subject **Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN**, from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. The full email was fetched again. Exact content: “Your request has been received and is being reviewed by our support staff.” This confirms receipt and review only; no technical confirmation is present.
- Searches for hide.me, IKEv2, Always-On VPN, DDM credential assets and the exact request subject returned the two previously sent outbound request copies (received/sent timestamps **2026-11-25 17:08:31Z** and **17:10:50Z**); they were excluded from provider-response status.
- SimpleMDM: no new Outlook message found for ticket **760357**, SimpleMDM, PDQ, Vi Zzyzx, the SimpleMDM request subject, ticket subject, credential assets or relevant technical terms. Sender-filter searches for **support@simplemdm.com** and **support@pdq.com** returned no messages. The earlier owner-provided screenshot from Vi Zzyzx remains existing evidence only and was not counted as a newly retrieved Outlook response.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered questions remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method, username format, LocalIdentifier, server FQDN, DDM Always-On compatibility, cryptographic proposals, DNS/IPv6 handling, MOBIKE/network transitions and fail-closed behavior.
  - SimpleMDM: personal-device/unsupervised Device Enrollment suitability; exact nested Always-On IKEv2 declaration support; secure credential-asset DataURL hosting/fetch and dependency ordering; DDM error/status visibility and recovery guarantees.
- Release-gate impact: **NO CHANGE**. Vendor responses remain a parallel evidence channel, not a build prerequisite. Release remains **NO-GO** pending spare-device pilot, all 18 critical tests, proven recovery/unenrollment, and independent CRITIC + GUARDIAN.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 04:19 Europe/Amsterdam

- Compared this run with the previous recorded audit at **2026-11-26 03:05 Europe/Amsterdam**, the known hide.me reference **LNGV40-EYGM9W**, SimpleMDM ticket **760357**, and existing owner-provided screenshot evidence from Vi Zzyzx.
- Reviewed the **50 most recent Outlook Inbox messages**, newest first. The newest message was received **2026-11-26 02:52:52Z / 03:52:52 Europe/Amsterdam**. Two messages arrived after the previous audit's latest-message timestamp (**02:16:57Z** and **02:52:52Z**); both are unrelated promotional messages. No new project-related message appeared in the recent Inbox page.
- Ran targeted searches for **LNGV40-EYGM9W**, **760357**, hide.me, SimpleMDM, IKEv2, Always-On VPN, DDM, credential assets, EAP-MSCHAPv2, LocalIdentifier, Device Enrollment, PDQ.com Solutions, Vi Zzyzx, personal/organizational device wording, ticket-update wording, and sender filters for **support@hide.zendesk.com**, **support@hide.me**, **support@simplemdm.com**, and **support@pdq.com**.
- hide.me: the sender-filter search returned only the previously recorded automated acknowledgement, subject **Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN**, from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. It confirms receipt and that support is reviewing the request only. No technical answer or new provider statement was found. Searches for IKEv2, Always-On VPN, DDM, credential assets, EAP-MSCHAPv2, LocalIdentifier and Device Enrollment returned only the two previously sent outbound request copies; these were excluded from response status.
- SimpleMDM: no new Outlook message found for ticket **760357**, SimpleMDM, PDQ.com Solutions, Vi Zzyzx, ticket-update wording, or relevant technical terms. Sender-filter searches for **support@simplemdm.com** and **support@pdq.com** returned no messages. The previous owner-provided screenshot from Vi Zzyzx remains existing evidence only and was not counted as a new Outlook reply.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered questions remain unchanged: hide.me has not confirmed native IKEv2 authentication/EAP method, username format, LocalIdentifier, server FQDN, DDM Always-On compatibility, cryptographic proposals, DNS/IPv6 handling, MOBIKE/network transitions or fail-closed behavior. SimpleMDM has not confirmed personal-device/unsupervised Device Enrollment suitability, acceptance of the exact nested Always-On IKEv2 declaration, secure credential-asset DataURL delivery/dependency ordering, DDM status/error visibility or recovery guarantees.
- Release-gate impact: **NO CHANGE**. Release remains **NO-GO**; critical tests remain **0/18**; spare-device pilot and recovery remain unverified; CRITIC and GUARDIAN remain unrun. Vendor responses remain a parallel evidence channel, not a build prerequisite.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 04:54 Europe/Amsterdam

- Compared this run with the prior recorded audit at **2026-11-26 04:19 Europe/Amsterdam**, the known hide.me reference **LNGV40-EYGM9W**, SimpleMDM ticket **760357**, and the existing owner-provided Vi Zzyzx screenshot evidence.
- Reviewed the **50 most recent Outlook Inbox messages**, newest first. The newest message was received **2026-11-26 03:32:10Z / 04:32:10 Europe/Amsterdam**. One new Inbox message arrived after the prior audit's latest message (**03:32:10Z**); it is an unrelated Alibaba promotional message.
- A mailbox-wide date-filter search for **received>=2026-11-26** returned four messages (newest **03:32:10Z**, oldest **00:50:09Z**); all four are unrelated promotional messages (Alibaba, Rendement en toekomst, and two LuckyGem messages).
- Targeted mailbox searches included: **LNGV40-EYGM9W**, **760357**, **SimpleMDM**, **Vi Zzyzx**, **PDQ.com**, **Your ticket has been updated**, **hide.me**, **IKEv2**, **DDM Always-On VPN**, **credential asset**, **Enroll by Link**, **payload UUID**, **unsupervised devices**, **Always-On**, subject filters for the hide.me and SimpleMDM request subjects, and sender filters for **support@hide.zendesk.com**, **support@simplemdm.com**, and **support@pdq.com**.
- hide.me: sender-filter search returned only the previously recorded automated acknowledgement, subject **Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN**, from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. It confirms receipt and support review only. Searches for **IKEv2**, **DDM Always-On VPN**, **Always-On**, and **credential asset** returned the two previously sent outbound request copies (received **17:08:31Z** and **17:10:50Z**, addressed to support@hide.me); these were excluded from provider-response status. No new hide.me-originated technical reply was found.
- SimpleMDM: searches for **760357**, **SimpleMDM**, **Vi Zzyzx**, **PDQ.com**, **Your ticket has been updated**, the SimpleMDM subject, **Enroll by Link**, **payload UUID**, and **unsupervised devices** returned no new Outlook response. Sender filters for **support@simplemdm.com** and **support@pdq.com** returned no messages. The earlier owner-provided Vi Zzyzx screenshot remains existing evidence only and was not counted as a new Outlook reply.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered questions remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method, username format, LocalIdentifier, server FQDN, DDM Always-On compatibility, cryptographic proposals, DNS/IPv6 handling, MOBIKE/network transitions, and fail-closed behavior.
  - SimpleMDM: personal-device/unsupervised Device Enrollment suitability; exact nested Always-On IKEv2 declaration support; secure credential-asset DataURL hosting/fetch and dependency ordering; DDM status/error visibility and recovery guarantees.
- Release-gate impact: **NO CHANGE**. Release remains **NO-GO**; critical tests remain **0/18**; spare-device pilot and recovery remain unverified; CRITIC and GUARDIAN remain unrun. Vendor replies remain a parallel evidence channel, not a build prerequisite.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 06:35 Europe/Amsterdam

- Compared this run with the prior recorded audit at **2026-11-26 04:54:47 Europe/Amsterdam**, the known hide.me reference **LNGV40-EYGM9W**, SimpleMDM ticket **760357**, and the existing owner-provided Vi Zzyzx screenshot evidence.
- Reviewed the **50 most recent Outlook Inbox messages**, newest first. The newest message was received **2026-11-26 04:36:03Z / 05:36:03 Europe/Amsterdam**. One new message appeared after the prior audit's newest-message timestamp (**03:32:10Z**); it is unrelated promotional mail (Funbet). No project-related message appeared in the recent Inbox page.
- A mailbox-wide date-filter search for **received>=2026-11-26** returned **five** messages (newest **04:36:03Z**, oldest **00:50:09Z**); all five are unrelated promotional mail (Funbet, Alibaba, Rendement en toekomst, and two LuckyGem messages).
- Ran **22 targeted mailbox searches** covering **LNGV40-EYGM9W**, **760357**, hide.me, SimpleMDM, Vi Zzyzx, PDQ.com, ticket-update wording, native IKEv2, DDM, Always-On VPN, credential assets, Enroll by Link, payload UUID, unsupervised devices, and sender filters for **support@hide.zendesk.com**, **support@simplemdm.com**, and **support@pdq.com**.
- hide.me: sender-filter search returned only the previously recorded automated acknowledgement, subject **Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN**, from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. The full email body was fetched again this run; it states only that the request has been received and is being reviewed. This confirms receipt/review only, not technical compatibility. Searches for **IKEv2**, **DDM Always-On VPN**, **Always-On**, and **unsupervised** returned the two previously sent outbound request copies (received **17:08:31Z** and **17:10:50Z**); these were excluded from provider-response status. No new hide.me-originated reply was found.
- SimpleMDM: searches for **760357**, **SimpleMDM**, **Vi Zzyzx**, **PDQ.com**, ticket-update wording, **Enroll by Link**, **credential asset**, **payload UUID**, and **unsupervised devices** returned no new Outlook response. Sender filters for **support@simplemdm.com** and **support@pdq.com** returned no messages. The earlier owner-provided Vi Zzyzx screenshot remains existing evidence only and was not counted as a new Outlook reply.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered questions remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method, username format, LocalIdentifier, server FQDN, DDM Always-On compatibility, cryptographic proposals, DNS/IPv6 handling, MOBIKE/network transitions, and fail-closed behavior.
  - SimpleMDM: personal-device/unsupervised Device Enrollment suitability; exact nested Always-On IKEv2 declaration support; secure credential-asset DataURL hosting/fetch and dependency ordering; DDM status/error visibility and recovery guarantees.
- Release-gate impact: **NO CHANGE**. Release remains **NO-GO**; critical tests remain **0/18**; spare-device readiness, runtime workflow, recovery/unenrollment, and independent CRITIC + GUARDIAN remain unverified/not passed. Vendor replies remain a parallel evidence channel, not a build prerequisite.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 07:17 Europe/Amsterdam

- Compared this run with the last committed mailbox audit at **2026-11-26 06:35:12 Europe/Amsterdam**, hide.me reference **LNGV40-EYGM9W**, SimpleMDM ticket **760357**, and the existing owner-provided Vi Zzyzx screenshot evidence.
- Searched the Outlook mailbox using 12 targeted queries: a combined query for the hide.me reference, ticket number, provider names, native IKEv2/DDM/Always-On and credential terms; exact reference **LNGV40-EYGM9W**; sender filters **from:support@hide.zendesk.com**, **from:support@simplemdm.com**, **from:support@pdq.com**; ticket **760357**; **SimpleMDM**; **PDQ.com**; **"native Apple iOS IKEv2"**; the SimpleMDM request subject phrase **"iOS 27 Always-On IKEv2 DDM with credential assets"**; **"Vi Zzyzx"**; and date filter **received>=2026-11-26**.
- The date-filter search returned **5 messages** dated 2026-11-26. The newest was received **2026-11-26 04:36:03Z / 05:36:03 Europe/Amsterdam**, the same newest timestamp recorded in the prior audit. The five messages were unrelated promotional mail (Funbet, Alibaba, Rendement en toekomst, and two LuckyGem messages). **No newer message than the previous audit's mailbox snapshot was found.**
- hide.me: sender-filter search for **support@hide.zendesk.com** returned only the previously recorded automated acknowledgement, subject **Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN**, from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. Its full text confirms only: **"Your request has been received and is being reviewed by our support staff."** It does not contain a technical answer. The exact-reference search returned no results; searches for native Apple iOS IKEv2 returned only the two previously sent outbound request copies (17:08:31Z and 17:10:50Z), not provider replies.
- SimpleMDM: searches for **760357**, **SimpleMDM**, **PDQ.com**, **Vi Zzyzx**, the SimpleMDM request subject phrase, and sender filters **support@simplemdm.com** / **support@pdq.com** returned no new Outlook response. The earlier Vi Zzyzx support reply remains the previously recorded owner-provided screenshot evidence only; no new email was retrieved.
- New relevant provider replies: **0**. New technical confirmations: **0**. No new provider statements or ticket updates were found.
- Unanswered items remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method, username format, LocalIdentifier, RemoteIdentifier and Netherlands server FQDN, official native iOS support, DDM Always-On and credential-asset compatibility, cryptographic proposals, DNS/IPv6 behavior, MOBIKE/network transitions, session limits and fail-closed behavior.
  - SimpleMDM: suitability for personal unsupervised Device Enrollment; support for the exact DDM Always-On IKEv2 declaration; credential-asset hosting/fetch, secure delivery and dependency ordering; DDM status/error visibility and recovery behavior.
- Release-gate impact: **NO CHANGE**. Release remains **NO-GO**; critical tests remain **0/18**; runtime pilot, recovery/unenrollment, CRITIC and GUARDIAN have not passed. Vendor replies remain a parallel evidence channel, not a build prerequisite.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 07:51 Europe/Amsterdam

- Compared this run with the prior committed audit at **2026-11-26 07:17:19 Europe/Amsterdam**, hide.me reference **LNGV40-EYGM9W**, SimpleMDM ticket **760357**, and the existing owner-provided Vi Zzyzx screenshot evidence.
- Reviewed the **50 most recent Outlook Inbox messages**, newest first. The newest message was received **2026-11-26 06:39:37Z / 07:39:37 Europe/Amsterdam**. One message arrived after the prior audit's newest Inbox timestamp (**04:36:03Z**); its subject concerns a wellness/massage treatment and Maastricht activities and is unrelated to PRIVATE SEARCH. No new provider response appeared in the recent Inbox page.
- A mailbox-wide date-filter search for **received>=2026-11-26** returned **6 messages**, newest **06:39:37Z / 07:39:37 Europe/Amsterdam**, oldest **00:50:09Z**. All six are unrelated promotional/marketing messages.
- Ran **31 targeted mailbox searches** covering **LNGV40-EYGM9W**, **760357**, hide.me, SimpleMDM, PDQ, Vi Zzyzx, the hide.me request subject, the SimpleMDM subject phrase **“iOS 27 Always-On IKEv2 DDM with credential assets”**, native Apple iOS IKEv2, IKEv2, DDM, Always-On VPN, EAP-MSCHAPv2, LocalIdentifier, credential assets, Enroll by Link, payload UUID, unsupervised devices, Device Enrollment, personal-device wording, ticket-update wording, date filters, and sender filters for **support@hide.zendesk.com**, **support@hide.me**, **support@simplemdm.com**, and **support@pdq.com**.
- hide.me: sender-filter search for **support@hide.zendesk.com** returned only the previously recorded acknowledgement, subject **Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN**, from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. The full body was fetched again; it states only: **“Your request has been received and is being reviewed by our support staff.”** This confirms receipt and review only, not technical compatibility. Searches for the native-IKEv2 subject and technical terms returned the two previously sent outbound request copies (17:08:31Z and 17:10:50Z); these were excluded from provider-response status.
- SimpleMDM: no new Outlook result for ticket **760357**, **SimpleMDM**, **PDQ**, **Vi Zzyzx**, the request subject phrase, ticket-update wording, credential assets, payload UUID, Device Enrollment, personal/unsupervised-device terms, or sender filters **support@simplemdm.com** / **support@pdq.com**. The earlier Vi Zzyzx support reply remains existing owner-provided screenshot evidence only; it is not a newly retrieved Outlook message.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered questions remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method, username format, LocalIdentifier, RemoteIdentifier and Netherlands server FQDN, official native iOS support without the app, DDM Always-On and credential-asset compatibility, cryptographic proposals, DNS/IPv6 behavior, MOBIKE/network transitions, session limits, and fail-closed behavior.
  - SimpleMDM: suitability for personal unsupervised Device Enrollment; support for the exact nested DDM Always-On IKEv2 declaration; secure credential-asset DataURL hosting/fetch and dependency ordering; DDM status/error visibility and recovery/unenrollment guarantees.
- Release-gate impact: **NO CHANGE**. Release remains **NO-GO**; critical tests remain **0/18**; runtime pilot, recovery/unenrollment, and independent CRITIC + GUARDIAN have not passed. Vendor replies remain a parallel evidence channel, not a build prerequisite.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 08:58 Europe/Amsterdam

- Compared this check with the prior recorded mailbox audit at **2026-11-26 07:51:38 Europe/Amsterdam**, hide.me reference **LNGV40-EYGM9W**, SimpleMDM ticket **760357**, and the existing owner-provided Vi Zzyzx screenshot evidence.
- Reviewed the **50 most recent Inbox messages** (the list endpoint indicated another page exists) and ran a mailbox-wide date search for **received>=2026-11-26**, which returned **8 messages**. The newest received message was **2026-11-26 07:10:37Z / 08:10:37 Europe/Amsterdam**. Two messages arrived after the prior audit timestamp: **“Ik zoek een man die weet wat hij wil”** at **07:02:36Z** and **“Herinnering: Controleer je langdurig niet gebruikte kenteken(s)!”** at **07:10:37Z**; neither is related to PRIVATE SEARCH. The date-filter result contained no hide.me or SimpleMDM response.
- Ran targeted mailbox searches for the hide.me reference and sender, **hide.me**, **native IKEv2**, **DDM Always-On**, **Always-On VPN**, **credential assets**, **SimpleMDM**, **760357**, **PDQ.com**, **Vi Zzyzx**, the SimpleMDM ticket subject, **Your ticket has been updated**, **organizationally owned devices**, **personal devices**, **Device Enrollment**, **EAP-MSCHAPv2**, **LocalIdentifier**, and **MOBIKE**, including sender filters for **support@hide.zendesk.com**, **support@simplemdm.com**, and **support@pdq.com**.
- hide.me: sender-filter search for **support@hide.zendesk.com** returned only the previously recorded acknowledgement, subject **Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. The full message was fetched again. It states only: **“Your request has been received and is being reviewed by our support staff.”** This confirms receipt and support review only; it contains no technical answer. Searches for the IKEv2/DDM terms returned the two already-recorded outbound request copies (17:08:31Z and 17:10:50Z), which were excluded from provider-response status.
- SimpleMDM: no new Outlook message was found for **760357**, **SimpleMDM**, **PDQ.com**, **Vi Zzyzx**, the ticket subject, ticket-update wording, personal/organizational-device terms, credential assets, or sender filters **support@simplemdm.com** / **support@pdq.com**. The earlier Vi Zzyzx reply remains the previously recorded owner-provided screenshot evidence only; it was not newly retrieved from Outlook.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered items remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method and username format; LocalIdentifier/RemoteIdentifier; Netherlands server FQDN; official native iOS support without the app; DDM Always-On and credential-asset compatibility; cryptographic proposals; DNS/IPv6 behavior; MOBIKE/network transitions; session limits; and fail-closed behavior.
  - SimpleMDM: suitability for personal unsupervised Device Enrollment; support for the exact DDM Always-On IKEv2 declaration; secure credential-asset hosting/fetch and dependency ordering; DDM status/error visibility; and recovery/unenrollment behavior.
- Release-gate impact: **NO CHANGE**. Release remains **NO-GO**; critical tests remain **0/18**; runtime pilot remains **NOT_STARTED**; CRITIC and GUARDIAN remain **NOT_RUN**. Vendor replies remain a parallel evidence channel, not a build prerequisite.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 10:28 Europe/Amsterdam

- Compared current Outlook findings with the prior recorded audit at **2026-11-26 08:58:03 Europe/Amsterdam**, hide.me reference **LNGV40-EYGM9W**, SimpleMDM ticket **760357**, and the existing owner-provided screenshot evidence from Vi Zzyzx.
- Reviewed the **100 most recent Inbox messages across two pages**. The newest message was received **2026-11-26 09:25:51Z / 10:25:51 Europe/Amsterdam**. Additional older messages remain available; targeted mailbox-wide searches were used for the vendor identifiers, subjects and project terms.
- The date-filter search `received>=2026-11-26` returned **36 messages**, newest **2026-11-26 09:25:51Z / 10:25:51 Europe/Amsterdam**. No result was a hide.me or SimpleMDM technical reply. **26 messages** arrived after the previous audit: 25 GitHub Actions notifications for failed `PRIVATE SEARCH Search Engine Checks` runs on the separate branch `private-search/search-engine-v1`, plus one unrelated Upway promotion. These were not treated as vendor responses or as evidence about the iOS VPN gate.
- Ran **26 targeted searches** covering the exact hide.me reference and sender, the exact hide.me request subject, native IKEv2, DDM Always-On, EAP-MSCHAPv2, LocalIdentifier, MOBIKE, credential assets, SimpleMDM ticket **760357**, SimpleMDM/PDQ sender filters, Vi Zzyzx, the exact SimpleMDM request subject, Enroll by Link, Device Enrollment, and the prior ticket-update wording.
- **hide.me:** sender-filter search for **support@hide.zendesk.com** returned only the previously recorded automated acknowledgement, subject **Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN**, from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. Its body says only: **“Your request has been received and is being reviewed by our support staff.”** This confirms receipt and support review only. It is not a technical compatibility confirmation. Searches for the exact request subject and technical terms returned only the two already-sent outbound request copies (17:08:31Z and 17:10:50Z); those were excluded from reply status.
- **SimpleMDM:** no new Outlook message found for ticket **760357**, SimpleMDM, PDQ/PDQ.com, Vi Zzyzx, the exact request subject **“Technical confirmation required: iOS 27 Always-On IKEv2 DDM with credential assets”**, ticket-update wording, Enroll by Link, or the searched credential/Device Enrollment/Always-On terms. Sender filters for **support@simplemdm.com** and **support@pdq.com** returned no results. The earlier Vi Zzyzx response remains the existing owner-provided screenshot evidence only; it was not newly retrieved from Outlook or counted as a new reply.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered items remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method and username format; LocalIdentifier/RemoteIdentifier; Netherlands server FQDN; official native iOS support without the app; DDM Always-On and credential-asset compatibility; cryptographic proposals; DNS/IPv6 behavior; MOBIKE/network transitions; session limits; and fail-closed behavior.
  - SimpleMDM: suitability for personal unsupervised Device Enrollment; support for the exact DDM Always-On IKEv2 declaration; secure credential-asset hosting/fetch and dependency ordering; DDM status/error visibility; and recovery/unenrollment behavior.
- Release-gate impact: **NO CHANGE**. Build-first policy remains active; vendor replies are not a build prerequisite. Release remains **NO-GO** pending evidence; critical tests remain **0/18**; runtime pilot remains **NOT_STARTED**; CRITIC and GUARDIAN remain **NOT_RUN**.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 11:27:51 Europe/Amsterdam

- Compared current Outlook findings with the prior recorded audit at **2026-11-26 10:28:28 Europe/Amsterdam**, hide.me reference **LNGV40-EYGM9W**, SimpleMDM ticket **760357**, and the existing owner-provided screenshot evidence from Vi Zzyzx.
- Searched the mailbox using a date filter for **2026-11-26**. The first result page returned **50 messages**, with more results available; newest received **2026-11-26 10:26:21Z / 11:26:21 Europe/Amsterdam** and oldest on that page **2026-11-26 08:38:29Z / 09:38:29 Europe/Amsterdam**. **32 messages** on the page were received after the prior audit timestamp. The returned new messages were unrelated GitHub notifications/deployment and workflow messages, promotions, and shopping/payment/shipping notices; none was a hide.me or SimpleMDM technical reply.
- Targeted mailbox searches were run for: **LNGV40-EYGM9W**; sender **support@hide.zendesk.com**; hide.me / IKEv2 / DDM Always-On; the exact hide.me request subject; **760357**; **SimpleMDM**; **Vi Zzyzx**; **PDQ**; sender filters **support@simplemdm.com** and **support@pdq.com**; “Your ticket has been updated”; “Enroll by Link”; “credential asset”; “personal devices”; “support ticket”; “Always-On VPN”; and **IKEv2 / LocalIdentifier**.
- **hide.me:** sender-filter search returned only the already-recorded acknowledgement, subject **Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. The full message was re-fetched. It states: **“Your request has been received and is being reviewed by our support staff.”** This confirms receipt and review only; it contains no technical answer. The two outbound request copies (17:08:31Z and 17:10:50Z) remain excluded from reply status.
- **SimpleMDM:** no new Outlook message found for ticket **760357**, SimpleMDM, Vi Zzyzx, PDQ, the searched support/update wording, Enroll by Link, credential asset, personal devices, or Always-On/IKEv2 project terms. Sender filters **support@simplemdm.com** and **support@pdq.com** returned no results. The prior Vi Zzyzx response remains existing owner-provided screenshot evidence only, not a newly retrieved Outlook message.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered items remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method and username format; LocalIdentifier/RemoteIdentifier; Netherlands server FQDN; official native iOS support without the app; DDM Always-On and credential-asset compatibility; cryptographic proposals; DNS/IPv6 behavior; MOBIKE/network transitions; session limits; and fail-closed behavior.
  - SimpleMDM: suitability for personal unsupervised Device Enrollment; support for the exact DDM Always-On IKEv2 declaration; secure credential-asset hosting/fetch and dependency ordering; DDM status/error visibility; and recovery/unenrollment behavior.
- Release-gate impact: **NO CHANGE**. Release remains **NO-GO_PENDING_TEST_EVIDENCE**; critical tests remain **0/18**; runtime pilot remains **NOT_STARTED**; CRITIC and GUARDIAN remain **NOT_RUN**. Vendor replies remain a parallel evidence channel, not a build prerequisite.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.



## Mailbox audit — 2026-11-26 12:26 Europe/Amsterdam

- Compared the current Outlook mailbox with the prior recorded audit at **2026-11-26 11:27:51 Europe/Amsterdam**, hide.me reference **LNGV40-EYGM9W**, SimpleMDM ticket **760357**, and the existing owner-provided screenshot evidence from Vi Zzyzx.
- Reviewed **124 recent mailbox messages across two pages** (page 1: 61; page 2: 63). Newest received: **2026-11-26T11:17:58Z UTC**; oldest in the reviewed pages: **2026-11-26T08:37:46Z UTC**. **70** messages were received after the previous audit timestamp. The reviewed interval contained unrelated GitHub workflow/deployment notifications and other non-vendor mail; no new hide.me or SimpleMDM technical reply was identified. The second page also reports older messages remain available.
- Targeted mailbox-wide searches covered: **LNGV40-EYGM9W**; `from:support@hide.zendesk.com`; hide.me; native Apple iOS IKEv2; DDM Always-On VPN; EAP-MSCHAPv2; LocalIdentifier/RemoteIdentifier; MOBIKE; credential assets; **760357**; SimpleMDM; Vi Zzyzx; PDQ/PDQ.com; `from:support@simplemdm.com`; `from:support@pdq.com`; the exact SimpleMDM request subject; “Your ticket has been updated”; Enroll by Link; Device Enrollment; personal/unsupervised devices; and the prior ticket-response wording.
- **hide.me:** sender-filter search for **support@hide.zendesk.com** returned exactly the already-recorded acknowledgement, subject **Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. The full message was fetched again. Exact body statement: **“Your request has been received and is being reviewed by our support staff.”** This confirms receipt and support review only; it contains no technical confirmation. Searches for hide.me / IKEv2 / DDM / Always-On returned the two previously sent outbound request copies (17:08:31Z and 17:10:50Z), which were excluded from response status.
- **SimpleMDM:** no new Outlook message found for ticket **760357**, SimpleMDM, Vi Zzyzx, PDQ/PDQ.com, the exact request subject, ticket-update wording, Enroll by Link, credential asset, Device Enrollment, personal/unsupervised devices, or related Always-On/IKEv2 terms. Sender filters `from:support@simplemdm.com` and `from:support@pdq.com` returned no results. The earlier Vi Zzyzx reply remains the existing owner-provided screenshot evidence only; it was not newly retrieved from Outlook or counted as a new response.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered items remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method and username format; LocalIdentifier/RemoteIdentifier; Netherlands server FQDN; official native iOS support without the app; DDM Always-On and credential-asset compatibility; cryptographic proposals; DNS/IPv6 behavior; MOBIKE/network transitions; session limits; and fail-closed behavior.
  - SimpleMDM: suitability for personal unsupervised Device Enrollment; support for the exact DDM Always-On IKEv2 declaration; secure credential-asset hosting/fetch and dependency ordering; DDM status/error visibility; and recovery/unenrollment behavior.
- Release-gate impact: **NO CHANGE**. Build-first policy remains active; vendor replies are not a build prerequisite. Release remains **NO-GO_PENDING_TEST_EVIDENCE**; critical tests remain **0/18**; runtime pilot remains **NOT_STARTED**; CRITIC and GUARDIAN remain **NOT_RUN**.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 13:11 Europe/Amsterdam

- Compared Outlook with the last recorded project audit at **2026-11-26 12:26:13 Europe/Amsterdam**, hide.me reference **LNGV40-EYGM9W**, SimpleMDM ticket **760357**, and the existing owner-provided SimpleMDM screenshot evidence from Vi Zzyzx.
- Queried recent Inbox mail (50-message first page; older results remain available). The newest message in that page was received **2026-11-26 11:17:58Z / 12:17:58 Europe/Amsterdam**, before the previous audit. A precise received-time filter for messages at or after **2026-11-26 11:26:13Z** returned **0 messages**. Therefore no new Inbox message arrived after the prior audit.
- Targeted Outlook searches covered: `from:support@hide.zendesk.com`; `LNGV40-EYGM9W`; hide.me; the exact hide.me request subject; native Apple iOS IKEv2; IKEv2; DDM Always-On VPN; EAP-MSCHAPv2; LocalIdentifier/RemoteIdentifier; MOBIKE; credential assets; ticket **760357**; SimpleMDM; the exact SimpleMDM request subject **“Technical confirmation required: iOS 27 Always-On IKEv2 DDM with credential assets”**; Vi Zzyzx; PDQ/PDQ.com; `from:support@simplemdm.com`; `from:support@pdq.com`; “Your ticket has been updated”; Enroll by Link; personal/unsupervised devices; and Always-On + credential-asset terms.
- **hide.me:** sender-filter search returned exactly the already-recorded automated acknowledgement, subject **Request received: Technical clarification required — native Apple iOS IKEv2 and DDM Always-On VPN**, from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. Exact statement: **“Your request has been received and is being reviewed by our support staff.”** It confirms receipt and review only; no technical answer. Searches for hide.me/IKEv2/exact request subject returned only the two previously sent outbound request copies (17:08:31Z and 17:10:50Z), excluded from provider-response status. The literal reference search itself returned no hit, but the sender-filter result independently verified the acknowledgement.
- **SimpleMDM:** no new Outlook message found. Searches for ticket **760357**, SimpleMDM, PDQ/PDQ.com, Vi Zzyzx, the exact request subject, ticket-update wording, Enroll by Link, credential asset, personal/unsupervised devices and related Always-On/IKEv2 terms returned no new message. Sender filters for **support@simplemdm.com** and **support@pdq.com** returned zero results. The previous Vi Zzyzx reply remains owner-provided screenshot evidence only, not a newly retrieved Outlook message.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered: hide.me native IKEv2 authentication/EAP method, username format, LocalIdentifier/RemoteIdentifier, Netherlands endpoint, official native iOS support, DDM Always-On/credential-asset compatibility, crypto proposals, DNS/IPv6, MOBIKE/roaming, session limits and fail-closed behavior. SimpleMDM personal unsupervised Device Enrollment suitability, exact DDM Always-On IKEv2 declaration, credential-asset hosting/fetch/dependency behavior, DDM error/status visibility and recovery/unenrollment behavior remain unconfirmed.
- Release-gate impact: **NO CHANGE**. Build-first policy remains active; vendor replies are not a build prerequisite. Release remains **NO-GO_PENDING_TEST_EVIDENCE**; critical tests **0/18**; runtime pilot **NOT_STARTED**; CRITIC and GUARDIAN **NOT_RUN**.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 14:22 CET

- Compared with the previous recorded audit at 13:11:25 CET. The Inbox interval filter `receivedDateTime ge 2026-11-26T12:11:25Z` returned 70 messages across two pages (63 + 7); all were unrelated GitHub workflow/deployment notifications, GitHub Actions usage notices, or other non-vendor mail. No new hide.me or SimpleMDM technical reply was present.
- Targeted searches covered hide.me and SimpleMDM sender filters, PDQ, ticket `760357`, reference `LNGV40-EYGM9W`, Vi Zzyzx, exact request subject terms, ticket-update wording, IKEv2, DDM Always-On, credential assets, Enroll by Link, and personal/unsupervised-device terms.
- **hide.me:** sender-filter search returned only the already-recorded automated acknowledgement from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 CET**, reference **LNGV40-EYGM9W**. It confirms receipt and support review only. No technical confirmation. Two matching IKEv2/credential-asset messages were the user's outbound request copies (17:08:31Z and 17:10:50Z), excluded from reply status.
- **SimpleMDM:** no new Outlook message for ticket **760357**, the exact submitted subject, or related project terms. Sender filters for **support@simplemdm.com** and **support@pdq.com** returned zero. The previous Vi Zzyzx response remains owner-provided screenshot evidence only, not a newly retrieved Outlook message.
- New relevant vendor replies: **0**. New technical confirmations: **0**. hide.me native IKEv2/authentication, identifiers, endpoint, DDM Always-On/credential assets, DNS/IPv6, MOBIKE and fail-closed remain unanswered. SimpleMDM personal/unsupervised enrollment suitability and the exact DDM Always-On IKEv2 credential-asset runtime workflow remain unconfirmed.
- Release gate impact: **NO CHANGE**. Release remains **NO-GO_PENDING_TEST_EVIDENCE**; critical tests **0/18**; runtime pilot **NOT_STARTED**; CRITIC and GUARDIAN **NOT_RUN**. No VPN configuration changed, no device enrolled, no runtime test performed, and no release granted.


## Mailbox audit — 2026-11-26 15:20 Europe/Amsterdam

- Compared the Outlook mailbox with the previous recorded audit at **2026-11-26 14:22:30 Europe/Amsterdam** and the existing hide.me reference **LNGV40-EYGM9W** / SimpleMDM ticket **760357**.
- Reviewed the 50 most recent mailbox messages. **16 messages** received after the prior audit cutoff (**2026-11-26 13:22:30Z**) were retrieved with full bodies; all were GitHub Actions / MASTER workflow notifications, not hide.me or SimpleMDM correspondence. The two messages at 13:22:04Z and 13:22:18Z were already included in the prior audit and were not recounted. Newest message in the new interval: **2026-11-26 13:55:32Z**.
- Targeted searches covered sender filters for **support@hide.zendesk.com**, **support@simplemdm.com**, and **support@pdq.com**; ticket **760357**; reference **LNGV40-EYGM9W**; SimpleMDM, PDQ/PDQ.com Solutions, Vi Zzyzx, ticket-update wording, the exact submitted subject **Technical confirmation required: iOS 27 Always-On IKEv2 DDM with credential assets**, and project terms including native Apple iOS IKEv2, DDM Always-On, credential assets, Enroll by Link, Device Enrollment, personal devices and unsupervised devices.
- **hide.me:** sender-filter search returned only the already-recorded acknowledgement from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. The full message was fetched again. It says only: “Your request has been received and is being reviewed by our support staff.” This confirms receipt and support review only; no technical confirmation. Searches for the request subject, native Apple iOS IKEv2, DDM Always-On and credential assets returned the two original outbound request copies (17:08:31Z and 17:10:50Z), which were excluded from reply status.
- **SimpleMDM:** no new Outlook response found for ticket **760357**, SimpleMDM, PDQ/PDQ.com Solutions, Vi Zzyzx, the ticket-update wording, the exact submitted subject, or the searched project terms. Sender filters for **support@simplemdm.com** and **support@pdq.com** returned zero. The earlier Vi Zzyzx response remains owner-provided screenshot evidence only; it was not newly retrieved from Outlook.
- New relevant vendor replies: **0**. New technical confirmations: **0**. Existing unanswered questions remain unchanged: hide.me native IKEv2 authentication/EAP method, identifiers, endpoint, DDM Always-On/credential-asset compatibility, DNS/IPv6, MOBIKE and fail-closed behavior; SimpleMDM personal/unsupervised enrollment suitability and the exact DDM Always-On IKEv2 credential-asset workflow.
- Release-gate impact: **NO CHANGE**. Release remains **NO_GO_PENDING_TEST_EVIDENCE**; critical tests **0/18**; runtime pilot **NOT_STARTED**; CRITIC and GUARDIAN **NOT_RUN**. No VPN configuration changed, no device enrolled, no runtime test performed, and no release granted.

## Mailbox audit — 2026-11-26 16:35 Europe/Amsterdam

- Compared the Outlook mailbox with the previous recorded audit at **2026-11-26 15:20:22 Europe/Amsterdam**, hide.me reference **LNGV40-EYGM9W**, SimpleMDM ticket **760357**, and the existing owner-provided Vi Zzyzx screenshot evidence.
- Reviewed the date-filtered Outlook results for **received>=2026-11-26**. Page 1 returned 50 messages and indicated more results; the next page begins at **2026-11-26 13:15:30Z**, before the previous audit cutoff (**2026-11-26 14:20:22Z**). Therefore all **13 messages** in the new interval were present on page 1. The newest interval message was received **2026-11-26 15:31:02Z / 16:31:02 Europe/Amsterdam**. The interval contained **12 GitHub Actions/MASTER/TokyoDoll workflow notifications** and **one unrelated LinkedIn career notification**; no vendor response appeared.
- Targeted searches covered: **LNGV40-EYGM9W**, **760357**, hide.me, SimpleMDM, native Apple iOS IKEv2, IKEv2, DDM, DDM Always-On, Always-On VPN, EAP-MSCHAPv2, LocalIdentifier/RemoteIdentifier-related terms, MOBIKE, credential assets, Enroll by Link, Device Enrollment, personal devices, unsupervised devices, Vi Zzyzx, PDQ.com Solutions, the exact SimpleMDM submitted subject, and “Your ticket has been updated”. Sender filters were also run for **support@hide.zendesk.com**, **support@simplemdm.com**, and **support@pdq.com**.
- **hide.me:** sender-filter search returned only the existing acknowledgement from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. The full message was fetched again. Its exact statement remains: **“Your request has been received and is being reviewed by our support staff.”** This confirms receipt and support review only; it contains no technical answer or compatibility confirmation. Searches for hide.me/IKEv2/DDM/Always-On terms returned the two original outbound request copies (17:08:31Z and 17:10:50Z), which were excluded from reply status.
- **SimpleMDM:** no new Outlook message found for ticket **760357**, the exact submitted subject, SimpleMDM, Vi Zzyzx, PDQ.com Solutions, ticket-update wording, or the searched technical/project terms. Sender filters for **support@simplemdm.com** and **support@pdq.com** returned zero results. The prior Vi Zzyzx reply remains existing owner-provided screenshot evidence only; it was not newly retrieved from Outlook.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered items remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method (including EAP-MSCHAPv2), username format, LocalIdentifier/RemoteIdentifier, Netherlands endpoint and crypto proposals, official native iOS support, DDM Always-On/credential-asset compatibility, DNS/IPv6 behavior, MOBIKE/network transitions, session limits and fail-closed behavior.
  - SimpleMDM: personal/unsupervised Device Enrollment suitability, exact DDM Always-On IKEv2 declaration support, secure credential-asset hosting/fetch and dependency ordering, DDM status/error visibility, and recovery/unenrollment behavior.
- Release-gate impact: **NO CHANGE**. Release remains **NO-GO_PENDING_TEST_EVIDENCE**; critical tests remain **0/18**; runtime pilot remains **NOT_STARTED**; CRITIC and GUARDIAN remain **NOT_RUN**. Vendor replies remain a parallel evidence channel, not a build prerequisite.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.

## Mailbox audit — 2026-11-26 17:26 Europe/Amsterdam

- Compared Outlook with the previous project audit at **2026-11-26 16:35:31 Europe/Amsterdam**, hide.me reference **LNGV40-EYGM9W**, SimpleMDM ticket **760357**, and the existing owner-provided Vi Zzyzx screenshot evidence.
- Queried Outlook for messages received from **2026-11-26 15:35:31Z** onward. The filtered listing returned **23 messages**, with **no further page**; newest was **2026-11-26 16:26:29Z / 17:26:29 Europe/Amsterdam**. All 23 were unrelated GitHub workflow notifications or marketing/promotional messages. No provider reply appeared.
- Targeted searches covered **LNGV40-EYGM9W**, **760357**, hide.me, SimpleMDM, PDQ, Vi Zzyzx, the exact submitted subjects, native Apple iOS IKEv2, DDM, Always-On VPN, EAP-MSCHAPv2, LocalIdentifier/RemoteIdentifier, MOBIKE, credential assets, Enroll by Link, Device Enrollment, personal/unsupervised devices, PDQ.com Solutions and ticket-update wording. Sender filters were run for **support@hide.zendesk.com**, **support@hide.me**, **support@simplemdm.com**, and **support@pdq.com**.
- **hide.me:** the sender-filter search returned only the existing acknowledgement from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. Its full body was fetched again. Exact statement: **“Your request has been received and is being reviewed by our support staff.”** This confirms receipt and support review only; no technical compatibility statement is present. The two original outbound request copies (17:08:31Z and 17:10:50Z) were excluded from reply status.
- **SimpleMDM:** no new Outlook message found for ticket **760357**, SimpleMDM, PDQ, Vi Zzyzx, the exact submitted subject, PDQ.com Solutions, ticket-update wording or the searched technical terms. Sender filters for **support@simplemdm.com** and **support@pdq.com** returned zero results. The earlier Vi Zzyzx response remains owner-provided screenshot evidence only; it was not newly retrieved from Outlook.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered items remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method, username format, LocalIdentifier/RemoteIdentifier, Netherlands endpoint and crypto proposals, DDM Always-On/credential-asset compatibility, DNS/IPv6 behavior, MOBIKE/network transitions, session limits and fail-closed behavior.
  - SimpleMDM: personal/unsupervised Device Enrollment suitability, exact DDM Always-On IKEv2 declaration support, secure credential-asset hosting/fetch and dependency ordering, DDM status/error visibility, and recovery/unenrollment behavior.
- Release-gate impact: **NO CHANGE**. Release remains **NO_GO_PENDING_TEST_EVIDENCE**; critical tests remain **0/18**; runtime pilot remains **NOT_STARTED**; CRITIC and GUARDIAN remain **NOT_RUN**. Vendor replies remain a parallel evidence channel, not a build prerequisite.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.

## Mailbox audit — 2026-11-26 17:55 Europe/Amsterdam

- Compared the Outlook mailbox with the previous audit at **2026-11-26 17:26:14 Europe/Amsterdam** and the last message already processed in that audit (**2026-11-26 16:26:29Z / 17:26:29 Europe/Amsterdam**).
- Retrieved the **50 most recent messages**, ordered by received time descending. The newest message is still **2026-11-26 16:26:29Z**, exactly the newest message recorded in the prior audit. No newer message appeared; the result indicates older messages remain available beyond the first page. No new unique mailbox messages were identified since the previously processed latest item.
- Targeted searches covered sender filters **from:support@hide.zendesk.com**, **from:support@hide.me**, **from:support@simplemdm.com**, **from:support@pdq.com**; identifiers **LNGV40-EYGM9W** and **760357**; provider names **hide.me**, **SimpleMDM**, **PDQ/PDQ.com Solutions**, **Vi Zzyzx**; exact submitted request subjects; and project terms **native Apple iOS IKEv2**, **IKEv2**, **DDM**, **DDM Always-On**, **Always-On VPN**, **EAP-MSCHAPv2**, **LocalIdentifier**, **MOBIKE**, **credential assets**, **Enroll by Link**, **Device Enrollment**, **personal devices**, and **unsupervised devices**.
- **hide.me:** sender-filter search returned only the existing acknowledgement from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. The full message was fetched again. Its only support statement is: **“Your request has been received and is being reviewed by our support staff.”** This confirms receipt and support review only; it provides no technical answer or compatibility confirmation. Searches for hide.me and the exact request subject / IKEv2 / DDM terms returned only the two previously sent outbound request copies (**2026-11-25 17:08:31Z** and **17:10:50Z**); they were excluded from provider-response status.
- **SimpleMDM:** no new Outlook response found. Searches for ticket **760357**, SimpleMDM, PDQ/PDQ.com Solutions, Vi Zzyzx, the exact submitted subject, ticket-update wording and relevant project terms returned no new supplier response. Sender filters for **support@simplemdm.com** and **support@pdq.com** returned zero. The earlier Vi Zzyzx response remains owner-provided screenshot evidence only; it was not newly retrieved from Outlook.
- New relevant provider replies: **0**. New technical confirmations: **0**. Existing unanswered items remain unchanged: hide.me native IKEv2 authentication/EAP method, username and identifiers, endpoint/crypto proposals, DDM Always-On and credential-asset compatibility, DNS/IPv6, MOBIKE/network transitions, session limits and fail-closed behavior; SimpleMDM personal/unsupervised Device Enrollment suitability and the exact DDM Always-On IKEv2 credential-asset workflow.
- Release-gate impact: **NO CHANGE**. Release remains **NO_GO_PENDING_TEST_EVIDENCE**; critical tests **0/18**; runtime pilot **NOT_STARTED**; CRITIC and GUARDIAN **NOT_RUN**. Vendor responses remain a parallel evidence channel, not a build prerequisite.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 19:23 Europe/Amsterdam

- Compared the Outlook mailbox with the previous audit at **2026-11-26 17:55:31 Europe/Amsterdam**; interval cutoff **2026-11-26 16:55:31Z**.
- Retrieved the **50 most recent messages**, ordered by received time descending. The newest message was received **2026-11-26 18:01:32Z / 19:01:32 Europe/Amsterdam**. **10 messages** were received after the prior audit cutoff. The next older result was **2026-11-26 16:26:29Z**, before the cutoff, so the first page contained the complete new interval. The 10 messages comprised six GitHub workflow notifications and four unrelated promotional/LinkedIn messages. No vendor reply appeared.
- Targeted mailbox searches covered sender filters **from:support@hide.zendesk.com**, **from:support@hide.me**, **from:support@simplemdm.com**, **from:support@pdq.com**; identifiers **LNGV40-EYGM9W** and **760357**; provider names **hide.me**, **SimpleMDM**, **PDQ/PDQ.com Solutions**, **Vi Zzyzx**; both exact submitted subjects; ticket-update wording; and technical terms **native Apple iOS IKEv2**, **IKEv2**, **DDM**, **DDM Always-On**, **Always-On VPN**, **EAP-MSCHAPv2**, **LocalIdentifier**, **RemoteIdentifier**, **MOBIKE**, **credential assets**, **Enroll by Link**, **Device Enrollment**, **personal devices**, and **unsupervised devices**.
- **hide.me:** the sender-filter search returned only the existing acknowledgement from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. The full message was fetched again. Exact statement: **“Your request has been received and is being reviewed by our support staff.”** This confirms receipt and support review only; it is not a technical compatibility confirmation. Searches for IKEv2/DDM/Always-On and technical questionnaire terms returned the two original outbound request copies (**17:08:31Z** and **17:10:50Z**), which were excluded from reply status.
- **SimpleMDM:** no new Outlook response for ticket **760357**. Sender filters for **support@simplemdm.com** and **support@pdq.com** returned zero. Searches for the ticket number, SimpleMDM, Vi Zzyzx, the exact submitted subject and ticket-update wording returned no new message. Technical-term matches were the original outbound hide.me requests, not supplier replies. The earlier Vi Zzyzx response remains owner-provided screenshot evidence only; its warning about organizationally owned devices and unsupervised-device limitations is not proof of technical impossibility and does not confirm the exact DDM Always-On IKEv2 + credential-asset workflow.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered items remain unchanged:
  - hide.me: native IKEv2 authentication/EAP method (including EAP-MSCHAPv2), username format, LocalIdentifier/RemoteIdentifier, Netherlands endpoint and crypto proposals, official native iOS support, DDM Always-On/credential-asset compatibility, DNS/IPv6 behavior, MOBIKE/network transitions, session limits and fail-closed behavior.
  - SimpleMDM: personal/unsupervised Device Enrollment suitability, exact DDM Always-On IKEv2 declaration support, secure credential-asset hosting/fetch and dependency ordering, DDM status/error visibility, and recovery/unenrollment behavior.
- Release-gate impact: **NO CHANGE**. Build-first policy remains active; vendor replies are a parallel evidence channel, not a build prerequisite. Release remains **NO_GO_PENDING_TEST_EVIDENCE**; critical tests **0/18**; runtime pilot **NOT_STARTED**; CRITIC and GUARDIAN **NOT_RUN**.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 20:25 Europe/Amsterdam

- Compared the Outlook mailbox with the previous recorded audit at **2026-11-26 19:23:52 Europe/Amsterdam**; interval cutoff **2026-11-26 18:23:52Z**.
- Retrieved the **50 most recent messages**, ordered by `receivedDateTime desc`. The newest was received **2026-11-26 19:01:24Z / 20:01:24 Europe/Amsterdam**; the oldest item on this page was **2026-11-26 13:55:32Z**, before the interval cutoff. Exactly **3 messages** fell after the previous audit cutoff, so the first page covered the complete new interval. They were unrelated promotional messages: **VakantieVeilingen** (18:30:13Z), **Woolsocks** (18:57:58Z), and **ICON. Amsterdam** (19:01:24Z). No supplier response appeared.
- Targeted mailbox searches covered sender filters `from:support@hide.zendesk.com`, `from:support@hide.me`, `from:support@simplemdm.com`, and `from:support@pdq.com`; identifiers **LNGV40-EYGM9W** and **760357**; providers **hide.me**, **SimpleMDM**, **PDQ/PDQ.com Solutions**, **Vi Zzyzx**; both exact submitted request subjects; ticket-update wording; and terms **native Apple iOS IKEv2**, **IKEv2**, **DDM Always-On**, **Always-On VPN**, **EAP-MSCHAPv2**, **LocalIdentifier**, **RemoteIdentifier**, **MOBIKE**, **credential assets**, **Enroll by Link**, **Device Enrollment**, **personal devices**, and **unsupervised devices**.
- **hide.me:** sender-filter search `from:support@hide.zendesk.com` returned only the existing acknowledgement from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25 17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. Its full body was fetched again. Exact statement: **“Your request has been received and is being reviewed by our support staff.”** This confirms receipt and support review only; it contains no technical answer or compatibility confirmation. The free-text and exact-subject searches returned the two original outbound hide.me request copies (**17:08:31Z** and **17:10:50Z**), not replies; both were excluded.
- **SimpleMDM:** no new Outlook response for ticket **760357**. Sender filters for **support@simplemdm.com** and **support@pdq.com** returned zero. Searches for **760357**, **SimpleMDM**, **PDQ.com Solutions**, **Vi Zzyzx**, the exact submitted subject and ticket-update wording returned no new supplier mail. Project-term matches for IKEv2/DDM/Always-On/identifiers/MOBIKE/credential assets were the original outbound hide.me requests; generic matches for **credential assets**, **Enroll by Link**, and **personal devices** also included unrelated older messages. The earlier **Vi Zzyzx** reply remains owner-provided screenshot evidence only; it was not newly retrieved from Outlook and is not a technical confirmation.
- New relevant provider replies: **0**. New technical confirmations: **0**. Existing vendor facts remain unchanged: hide.me confirms receipt/review only; SimpleMDM's screenshot warns that the platform is intended for organizationally owned devices and that many features may not work on unsupervised devices, but does not prove technical impossibility or confirm the exact DDM Always-On IKEv2 + credential-asset workflow.
- Unanswered items remain unchanged:
  - hide.me: native IKEv2/IPsec support and authentication/EAP method (including EAP-MSCHAPv2), username format, LocalIdentifier/RemoteIdentifier, Netherlands endpoint and crypto proposals, DDM Always-On/credential-asset compatibility, DNS/IPv6 behavior, MOBIKE/network transitions, session limits and fail-closed behavior.
  - SimpleMDM: personal/unsupervised Device Enrollment suitability, exact DDM Always-On IKEv2 declaration support, credential-asset hosting/fetch and dependency ordering, DDM status/error visibility, and recovery/unenrollment behavior.
- Release-gate impact: **NO CHANGE**. Build-first policy remains active; vendor replies are a parallel evidence channel, not a build prerequisite. Release remains **NO_GO_PENDING_TEST_EVIDENCE**; critical tests **0/18**; runtime pilot **NOT_STARTED**; CRITIC and GUARDIAN **NOT_RUN**.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 21:41 Europe/Amsterdam

- Compared Outlook with the previous recorded project audit at **2026-11-26 20:25:03 Europe/Amsterdam**; exclusive interval cutoff **2026-11-26T19:25:03Z**.
- Retrieved the **50 most recent messages** ordered by `receivedDateTime desc`. The newest was **2026-11-26T19:52:05Z** and the oldest on the page was **2026-11-26T14:59:42Z**; the page contains **1 message after the interval cutoff**, so the complete new interval is covered by page 1. That message was an unrelated Secret Parcs promotional email (subject **“Dit is je allerlaatste kans! 🖤”**, received **19:52:05Z / 20:52:05 Europe/Amsterdam**). No relevant vendor message appeared.
- Mailbox searches covered sender filters **support@hide.zendesk.com**, **support@hide.me**, **support@simplemdm.com**, **support@pdq.com**; reference **LNGV40-EYGM9W**; ticket **760357**; provider names **hide.me**, **SimpleMDM**, **Simple MDM**, **PDQ.com Solutions**, **Vi Zzyzx**; exact/partial submitted subject wording; and terms **IKEv2**, **DDM Always-On**, **EAP-MSCHAPv2**, **credential assets**, **Enroll by Link**, **Device Enrollment**, **personal devices**, and **unsupervised devices**.
- **hide.me:** sender-filter search returned only the existing acknowledgement from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25T17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**. The full message was fetched again; its substantive statement remains: **“Your request has been received and is being reviewed by our support staff.”** This confirms receipt and support review only, not technical compatibility. IKEv2/DDM/credential-asset searches matched the two original outbound request copies (**2026-11-25T17:08:31Z** and **17:10:50Z**) and not a supplier response.
- **SimpleMDM:** no new Outlook reply for ticket **760357**. Searches for **support@simplemdm.com**, **support@pdq.com**, **760357**, **SimpleMDM**, **Simple MDM**, **PDQ.com Solutions**, **Vi Zzyzx**, the SimpleMDM submitted subject and “Your ticket has been updated” returned no new relevant message. The prior Vi Zzyzx screenshot remains owner-provided evidence only; it is not a newly retrieved Outlook message and does not confirm the exact DDM Always-On IKEv2 + credential-asset workflow.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered hide.me items remain: official native iOS IKEv2/IPsec support; EAP method including EAP-MSCHAPv2; username format; LocalIdentifier/RemoteIdentifier; Netherlands endpoint and crypto proposals; DDM Always-On/credential-asset compatibility; DNS/IPv6; MOBIKE/network transitions; session limits; fail-closed behavior.
- Unanswered SimpleMDM items remain: personal/unsupervised Device Enrollment suitability; exact DDM Always-On IKEv2 declaration support; credential-asset hosting/fetch and dependency ordering; DDM status/error visibility; recovery and unenrollment behavior.
- Release-gate impact: **NO CHANGE**. Build status remains **IN_PROGRESS_NO_WAIT_PREPARATION**; release remains **NO_GO_PENDING_TEST_EVIDENCE**; critical tests **0/18**; runtime pilot **NOT_STARTED**; CRITIC **NOT_RUN**; GUARDIAN **NOT_RUN**. Vendor replies remain a parallel evidence channel, not a build prerequisite.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 22:14 Europe/Amsterdam

- Compared Outlook with the previous project audit at **2026-11-26 21:41:13 Europe/Amsterdam**; exclusive interval cutoff **2026-11-26T20:41:13Z**.
- Searched the **50 most recent messages** (received>=2026-11-26). The newest message was **2026-11-26T19:52:05Z / 20:52:05 Europe/Amsterdam**, earlier than the previous audit cutoff; the remaining results were older. The first page therefore contains the complete interval and **no new messages**. The mailbox query has older pages, but they cannot contain newer messages than the first page.
- Targeted searches covered **support@hide.zendesk.com**, **support@hide.me**, **support@simplemdm.com**, **support@pdq.com**, reference **LNGV40-EYGM9W**, ticket **760357**, both submitted subject lines, **Your ticket has been updated**, **hide.me**, **SimpleMDM**, **PDQ.com Solutions**, **Vi Zzyzx**, and the project terms **native iOS IKEv2, DDM Always-On, EAP-MSCHAPv2, LocalIdentifier, RemoteIdentifier, MOBIKE, credential assets, Enroll by Link, Device Enrollment, personal devices** and **unsupervised devices**.
- **hide.me:** no new reply. The only sender-filter result is the existing acknowledgement from **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25T17:11:05Z**, reference **LNGV40-EYGM9W**. The current search preview again states: **“Your request has been received and is being reviewed by our support staff.”** This confirms receipt and support review only; no technical compatibility is confirmed. Searches for native IKEv2/credential assets returned the two original outbound request copies (**17:08:31Z** and **17:10:50Z**), excluded from reply counts.
- **SimpleMDM:** no new Outlook reply for ticket **760357**. Searches for **support@simplemdm.com**, **support@pdq.com**, ticket/reference IDs, **SimpleMDM**, **PDQ.com Solutions**, **Vi Zzyzx**, exact submitted subject, ticket-update wording and technical terms found no new supplier response. The prior **Vi Zzyzx** response remains owner-provided screenshot evidence only; it is not a new Outlook message or technical confirmation.
- New relevant supplier replies: **0**. New technical confirmations: **0**.
- Unanswered hide.me items remain: native iOS IKEv2/IPsec without its app; authentication/EAP method including EAP-MSCHAPv2; username and identifiers; Netherlands endpoint and crypto proposals; DDM Always-On/credential-asset compatibility; DNS/IPv6; MOBIKE/network transitions; session limits; fail-closed behavior.
- Unanswered SimpleMDM items remain: suitability for personal/unsupervised Device Enrollment; exact iOS 27 DDM Always-On IKEv2 declaration support; credential-asset hosting/fetch and dependency ordering; status/error visibility; recovery and unenrollment behavior.
- Release-gate impact: **NO CHANGE**. Build remains **IN_PROGRESS_NO_WAIT_PREPARATION**; release remains **NO_GO_PENDING_TEST_EVIDENCE**; critical tests **0/18**; runtime pilot **NOT_STARTED**; CRITIC **NOT_RUN**; GUARDIAN **NOT_RUN**. Vendor replies remain a parallel evidence channel, not a build prerequisite.
- MASTER orchestration/evidence reconciliation was performed in this run. No separate MASTER CRITIC/GUARDIAN agent runtime was available; neither is claimed as executed or passed.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.


## Mailbox audit — 2026-11-26 23:36 Europe/Amsterdam

- Compared Outlook with the previous recorded project audit at **2026-11-26 22:14:23 Europe/Amsterdam**; exclusive interval cutoff **2026-11-26T21:14:23Z**.
- Requested the 50 most recent messages ordered by `receivedDateTime desc`; Outlook returned **35 messages** and indicated older pagination. The newest message was **2026-11-26T22:24:29Z / 23:24:29 Europe/Amsterdam**. The next older message was **19:01:24Z**, before the interval cutoff, so the complete new interval is covered on page 1. The only new message was an unrelated MediaMarkt promotional email, subject **“Er wacht je een kleine verrassing😊”**. No relevant vendor message appeared.
- Targeted searches covered both supplier sender identities (**support@hide.zendesk.com**, **support@hide.me**, **support@simplemdm.com**, **support@pdq.com**); hide.me reference **LNGV40-EYGM9W**; SimpleMDM ticket **760357**; both exact submitted subjects; **SimpleMDM**, **PDQ.com Solutions**, **Vi Zzyzx**, **Your ticket has been updated**, and the project terms **IKEv2**, **DDM Always-On**, **EAP-MSCHAPv2**, **LocalIdentifier**, **RemoteIdentifier**, **MOBIKE**, **credential assets**, **Enroll by Link**, **Device Enrollment**, **personal devices** and **unsupervised devices**.
- **hide.me:** no new reply. This run's sender/reference searches returned no results, and the prior acknowledgement was **not freshly re-fetched**. The existing project baseline still records **hide.me Support <support@hide.zendesk.com>**, received **2026-11-25T17:11:05Z / 18:11:05 Europe/Amsterdam**, reference **LNGV40-EYGM9W**, with the exact statement **“Your request has been received and is being reviewed by our support staff.”** That prior evidence confirms receipt and support review only; it does not confirm technical compatibility. The two original outbound request copies (**17:08:31Z** and **17:10:50Z**) were excluded from reply counts.
- **SimpleMDM:** no new Outlook reply for ticket **760357**. Current searches for the SimpleMDM/PDQ support addresses, ticket number, provider names, Vi Zzyzx, ticket-update wording and submitted subject returned no new result. The earlier Vi Zzyzx screenshot remains owner-provided evidence only, not a new Outlook message or technical confirmation.
- New relevant provider replies: **0**. New technical confirmations: **0**.
- Unanswered hide.me items remain: official native iOS IKEv2/IPsec support without the app; EAP method including EAP-MSCHAPv2; username format and identifiers; Netherlands endpoint and crypto proposals; DDM Always-On/credential-asset compatibility; DNS/IPv6; MOBIKE/network transitions; session limits; fail-closed behavior.
- Unanswered SimpleMDM items remain: personal/unsupervised Device Enrollment suitability; exact DDM Always-On IKEv2 declaration support; credential-asset hosting/fetch and dependency ordering; DDM status/error visibility; recovery and unenrollment behavior.
- Release-gate impact: **NO CHANGE**. Build remains **IN_PROGRESS_NO_WAIT_PREPARATION**; release remains **NO_GO_PENDING_TEST_EVIDENCE**; critical tests **0/18**; runtime pilot **NOT_STARTED**; CRITIC **NOT_RUN**; GUARDIAN **NOT_RUN**. Supplier replies remain a parallel evidence channel, not a build prerequisite.
- MASTER evidence reconciliation was performed. No separate MASTER CRITIC/GUARDIAN agent runtime was available; neither is claimed as executed or passed.
- No VPN configuration changed; no device enrolled; no runtime test performed; no release granted.
