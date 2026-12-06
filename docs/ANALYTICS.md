# Matomo

6 December 2026 consent presentation: use a centered native modal with readable typography, a dimmed background, keyboard focus and equally prominent Allow/Decline controls that remain visible on small screens. With no saved choice, keep it open until an explicit choice; do not dismiss on scrolling, backdrop clicks or Escape. Allow the privacy notice to be read without choosing, then show the prompt again on other public pages. Preserve existing choices, 180-day expiry, DNT/GPC, route/environment gates and later withdrawal through the footer preferences control. No tracking starts before consent.

The organizer supplied https://stats.noregt.com/ and site ID 2 on 2 December
2026. No analytics account, API token, paid service or new host is provisioned.

The integration deliberately uses Matomo's supported HTTP Tracking API rather
than installing arbitrary remote JavaScript beside the registration form. It
counts public page views, including SvelteKit navigation, without automatically
tracking links, form input, goals, sessions or downloads. Unique visitor counts
can be less accurate without a persistent visitor ID. No campaign parameters
are transmitted in this slice.

Only the production www origin is enabled. Both a public localized route and
explicit visitor consent are required. DNT/GPC prevent tracking. Unknown,
expired, declined or inaccessible stored preferences mean no tracking. The
allow/decline preference is stored in localStorage for 180 days; controls at the
bottom of every public page permit a change or withdrawal. Closing/rejecting
does not affect registration.

Payload: idsite=2, rec=1, apiv=1, cookie=0, send_image=0, canonical public URL
without query/fragment, and public page title. POST with credentials omitted,
no HTTP referrer, no redirects and keepalive. No remote script is loaded, so it
cannot inspect forms or follow a SPA navigation into a private page. Analytics
failures are ignored. Duplicate path views due solely to query/hash changes
or form invalidation are suppressed.

The server receives browser/IP connection metadata. The Matomo administrator
must manage IP masking, retention, access, exclusions of organizer IPs and
deletion in that separate installation. The app does not claim that enabling
cookieless statistics alone makes consent unnecessary. The bilingual privacy
notice explains the integration and withdrawal.

Validation: unit tests cover consent/environment/route gates, removal of URL
secrets, preference expiry and cookie/referrer omission. After deployment,
verify no Matomo request before consent or on private/admin pages, then one
public page view after allowing and another after public navigation. Verify
withdrawal stops further requests. The Matomo administrator can confirm the
site-2 visit log; no dashboard credentials are needed in this repository.

Reference: https://developer.matomo.org/api-reference/tracking-api
