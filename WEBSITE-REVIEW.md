# Website corrections review — 11 December 2026

Scope: Sections 12–13 of the supplied 6 December review. Changes are local; they have not been deployed. Existing user edits were preserved.

## Status and change log

| Item | Status |
| --- | --- |
| Named homepage statistics and IT/CCTV claims | Already absent from local source. Live homepage still contains the old statistics and needs deployment. |
| Other unsupported claims | Removed vendor authorization, validated NCA compliance, blanket SBC compliance, licensing/issuance claims and uninterrupted-power wording from shared service content. No replacement statistics or CCTV retention period added. |
| Opening screen | Added the supplied headline and service introduction, readable overlay, quotation action and prominent IT/CCTV and maintenance/AMC links. Existing blue styling retained. |
| Company profile | Added a profile action. Without an approved URL it honestly says “Request Company Profile” and opens email. Set NEXT_PUBLIC_COMPANY_PROFILE_URL to the approved document URL before rebuilding. No approved profile PDF identified in public assets. |
| WhatsApp | Hero action is conditional on NEXT_PUBLIC_WHATSAPP_BUSINESS_NUMBER. Awaiting the approved business number; the telephone number has not been assumed to be WhatsApp. |
| Enquiry fields | Company name, business email and optional location already present and included in the email draft. Added explicit post-action guidance that no enquiry has been sent by the website. |
| Enquiry delivery | NOT verified. Current form uses mailto, with no server submission endpoint. Needs an approved sender/service configuration and a team member to confirm the controlled test receipt. No test email sent. |
| Social links | Existing local LinkedIn and Instagram URLs retained; no placeholder social links found. Account ownership/activity still requires company confirmation. |
| Navigation | Repaired missing sectors/projects anchors and cross-page footer links; removed the nonexistent safety-charter link; careers now opens an email enquiry. Static local-link scan found no unresolved paths (dynamic news and service routes excluded from that scan). |
| Search copy | Updated homepage metadata to describe the full service scope and removed unsupported certification/material claims from the llms.txt introduction and supply description. Search-engine refresh is outside this change. |
| Certification publication | Existing certificate PDFs and verification record are present. Section 1 was not supplied; publication approval is unresolved. Existing certification sections retained pending management instruction. |
| Work examples | Existing gallery has site photos, scope descriptions and video clips. No new work examples invented. Ownership and publication permission require company confirmation; media contents were not visually audited. |
| Email and company details | Existing department emails, phone and Al Khobar location retained. Mailbox activity/monitoring cannot be confirmed from code. No new addresses or branches added. |
| Arabic | No Arabic route or locale implementation identified; RTL acceptance testing remains outstanding. |
| Scheduled social posts | No connected social publishing source inspected; remains outstanding. |

## Verification

- `npx tsc --noEmit`: passed.
- `npm run build`: passed; 51 pages generated, including homepage and IT/CCTV page.
- Named prohibited-claim search across app, components, data, lib and llms.txt: no matches.
- `npm run lint`: blocked by an existing `react-hooks/set-state-in-effect` error at components/ui/connoisseur-stack-interactor.tsx:272; 11 warnings also reported.
- Web retrieval of https://alfa-gulf.com/ succeeded and exposed old homepage claims. Retrieval of the www host and IT/CCTV page failed through the web tool. Shell HTTPS requests were blocked by the environment proxy. These failures do not establish a website outage or verify redirection.
- No browser automation package or browser tool was available in this session. Desktop/mobile screenshots, interactions, wrapping, video contents, loading performance and HTTPS redirect behavior remain unverified in a normal browser.

## Pages to review after deployment

- https://alfa-gulf.com/
- https://alfa-gulf.com/services/cctv-it-sales
- https://alfa-gulf.com/services/it-solutions/managed-services
- https://alfa-gulf.com/about-us

Before sign-off: supply the approved profile URL, WhatsApp number and Section 1 instructions; confirm social accounts, monitored mailboxes and media permissions; configure and test enquiry delivery with the responsible team; complete desktop/mobile, RTL and both-host HTTPS checks and capture screenshots. Website changes do not establish vendor-onboarding approval.
