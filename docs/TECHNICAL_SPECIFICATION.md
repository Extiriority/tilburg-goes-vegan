# Tilburg Goes Vegan — Codex Handoff

Local payment pilot authorized on feature/payment-solution: see PAYMENTS.md. The local January 4 pilot connects public and exact-date quick signup to atomic payment reservations, private payment links and manual bank approval. Payment review is merged into the participant list. Pilot mail delivery and automatic finalization remain disabled. Preserve existing behavior and seven-day identity retention; no deployment or live bank/email tests.

Late absence copy: politely request the €7 per-person contribution after the cancellation deadline for confirmed guests/helper chefs, explaining planned groceries. This is appreciation, not a mandatory charge or online payment. Do not request it from waiting-list participants or free Main Chefs. Show this in private-page notice, FAQ and participant confirmation/reminder emails; do not resend existing mail.

22 December 2026 cancellation deadline: participant cancellation closes at the existing Saturday 16:00 Europe/Amsterdam registration cutoff, enforced with both request and database clocks. After cutoff the private page shows a yellow explanation about fixed shopping/preparation numbers and asks people who cannot attend to contact organizers. Details remain editable until dinner starts; viewing remains available until dinner ends. Organizer cancellations, undecided expiry, meal allocation and retention stay unchanged. Update homepage, FAQ and email guidance in both languages. Staging review before production.

18 December form layout: remove the nested Other allergens disclosure. Public signup shows main allergen choices with existing icons and a direct free-text dietary/preparation field, including a coriander example. Keep existing secondary selections editable rather than silently dropping them; organizer/private editors retain the full catalog. General comments explicitly direct dietary information to the allergy/intolerance field. Consent, encoding and retention remain unchanged.

18 December 2026 staging increment: blog content supports up to 40 ordered text/photo blocks, with captions, separate alt text, reorder/removal and a separate card cover. Legacy bodies and covers remain intact. Inline photos reuse crop/WebP processing, draft protection, optimistic versions and unreferenced-asset cleanup. Display Next Up/R-newt support links and supplied logos, plus giang.dev credit, on public pages. Recipe schema includes step names and an organization author fallback; never invent ratings, nutrition or times.

18 December signup amendment: add an invisible honeypot and signed form-age check (2 seconds–24 hours), bound to the existing idempotency token, alongside current rate limits. No third-party CAPTCHA, new tracking or participant account. Organizer signup/cancellation alerts keep their existing notes and exclude dietary data. Dietary email remains limited to the existing registration-closing summary and its +24h deletion deadline. Do not resend historical messages. Staging review before production.

Announcement progress: a thin bottom-border bar follows the ten-second autoplay cycle. Pause both elapsed time and the bar on hover, focus, manual pause or hidden tabs; manual navigation resets it. Single announcements have no bar. Preserve reduced-motion autoplay defaults. Staging only.

10 December blog-card layout: larger cards on homepage and blog list, two columns above 700px and one column on mobile. Preserve whole-card links and optional right-side photos. Staging only.

6 December 2026 consent presentation: use a centered native modal with readable typography, a dimmed background, keyboard focus and equally prominent Allow/Decline controls that remain visible on small screens. With no saved choice, keep it open until an explicit choice; do not dismiss on scrolling, backdrop clicks or Escape. Allow the privacy notice to be read without choosing, then show the prompt again on other public pages. Preserve existing choices, 180-day expiry, DNT/GPC, route/environment gates and later withdrawal through the footer preferences control. No tracking starts before consent.

5 December 2026: add confirmed names/roles/extra-guest counts to future closing summaries only. Do not resend the already-delivered 7 December summary. Existing private organizer access and scheduled-end +24h deletion still apply.

Public-sharing copy (5 December 2026): do not display a coming-soon registration notice when registration is configured. Retain honest unavailable fallbacks and existing date/deadline rules. Describe guest/helper signup, community-assigned Main Chefs and published recipes in the present tense, in both languages.

Registration-closing summary (3 December 2026): after cutoff expiry, meal allocation and waiting-list processing, queue one event-level registration_summary intent per configured organizer. Recheck both request/database clocks, scheduled event and cutoff; catch up only before dinner starts. Render current counts at sending (confirmed seats/roles including extra guests and organizer additions, website booking/waiting/reminder/cancelled totals, frozen meal allocation), deduplicated confirmed dietary reports plus gathering reports, event/venue and an admin link. Include a separate confirmed-name list with roles and extra-guest counts (including organizer additions), without emails, comments or management credentials. Keep dietary reports combined in their own section, not associated with individual names; free dietary text may still identify someone. Never persist rendered bodies/dietary text in outbox/audit/logs. Recheck current organizer access and event status before sending. Dietary-summary intents/attempts expire at dinner end +24h; organizers must also delete mailbox copies by then. Subsequent changes use existing cancellation/late-dietary alerts, not a second summary.

Cancellation email amendment (3 December 2026): all participant cancellations, including guests and waiting-list/reminder-only bookings, queue an idempotent organizer_cancellation alert to the configured organizers. Apply to private-link and admin cancellations. Include current contact details, role/status, extra guests and optional general notes; exclude dietary fields and private management tokens. Reply goes to the participant. Keep existing dinner-day vacancy handling and linked outbox deletion/retention. Name-only walk-ins have no participant email flow.

Confirmed participant emails use the saved role for arrival guidance: guests see dinner at 19:00 and optional chat/games from 18:00, with no cooking invitation. Helper chefs and Main Chefs are expected at 17:00 to cook. Preserve group payment totals, the free Main Chef meal and paid extra guests, in Dutch and English.

3 December 2026 registration amendment: public signup offers Guest and Helper chef only; reject Main Chef at the public server validation boundary. Main Chefs must have attended once and joined the private WhatsApp community, where assignments are arranged and then recorded by organizers. No automatic attendance/membership verification or participant accounts. Queue one idempotent organizer_signup alert per new registration (including waitlist/reminder-only), replacing the initial volunteer-only alert. Include current name, email, role, status, extra guest count and optional general comments, never dietary fields or management tokens. Keep existing cancellation/promotion alerts. Include the configured private community invitation in confirmed/waitlisted participant emails for all roles, with a labelled HTML link, preceded by an explicit question/comments invitation explaining that these can be shared via WhatsApp; never commit the invitation or expose it in public markup. Organizer mailbox copies require manual deletion by dinner end +7 days; application cleanup still cascades outbox rows.

Version 1.0 | 14 October 2026

Serving adjustment amendment: public recipes with a saved servings value offer a 1–1000 portion control and reset. Scale ingredient quantities from the original amount, supporting decimal comma/point, fractions, ranges, packet counts and recognized approximate counts. Do not scale individual package sizes. Preserve qualitative amounts; flag ambiguous numeric quantities for review. Keep instructions, cooking times, temperatures, per-serving nutrition and canonical Recipe JSON-LD at their original values, with an explicit instruction-text notice when scaled. This is a local display adjustment, not a stored recipe edit. Recipes without a base portion count have no adjustment control.

Matomo amendment (2 December 2026): use the supplied stats.noregt.com instance, site ID 2, for opt-in public page statistics through Matomo's HTTP Tracking API. This supersedes Cloudflare Web Analytics as the planned site statistics integration. No third-party tracking JavaScript, automatic link/form tracking, visitor IDs or tracking cookies. Exclude private/admin pages, errors and non-production; strip queries, fragments and referrers. Respect DNT/GPC, persist an allow/decline choice for 180 days, and allow withdrawal on every public page. No conversion/marketing attribution is introduced in this slice. See ANALYTICS.md.

Pantry amendment: organizers track shared ingredients across editions in an authenticated pantry panel. Maintain exact remaining amounts and selected units (g, kg, ml, l, pieces, jars, cans or packets), with up to three decimals. Zero amounts appear in a red empty-items section above the searchable list; unknown amounts remain Not counted. Use the organizers’ 74-item inventory supplied on 2 December 2026 as starting stock in spices/herbs, liquids, baking and other. Preserve tablespoons, cubes, half jars/bulbs and optional packaging notes (packet amounts are stored as total grams). Replace only untouched starter placeholders; retain edited/custom rows. Support bilingual fuzzy search/highlighting, category icons, adding/editing and stale-write protection. A clipboard button copies counted stock and empty items for manual WhatsApp sharing, with only a count of uncounted items. No messages are sent, no participant details are included and no shopping list is automatically calculated from recipes.

Email presentation amendment: HTML notifications show one labelled management anchor below the dinner details, without a visible bearer URL or duplicate button. Plain-text alternatives retain the full management URL.

Main Chef communication: chefs buy groceries for their dish and are fully reimbursed. Their confirmation emails explain that organizers will contact them before shopping to coordinate dishes with other chefs, discuss the budget and check ingredients already available. This is manual organizer follow-up, not automated menu/course assignment.

Registration layout amendment: initially show name, email, role and date. Use native disclosures for extra guests (default zero), allergies with explicit consent inside, and optional comments. Keep values when collapsed. Reminder-only selection sits below the primary button and changes its label to Request reminder; it still reserves no place. Use a short retention note linking to the full privacy notice. Validation opens the affected optional section.

2 December 2026 homepage amendment: use click-to-load Google Maps and Google Maps directions. Dinner at 19:00 is the main arrival option; cooking from 17:00 and chat/games from 18:00 are optional alternatives. Hero plants respond smoothly to desktop scrolling and sway continuously on mobile while visible, respecting reduced-motion preferences.

Private management deadline amendment: participants can edit details before dinner starts and cancel only before Saturday 16:00. Their private link remains available for viewing until dinner ends. The earlier Saturday confirmation deadline still applies.

Gathering horizon amendment: maintain six upcoming fortnightly occurrences for planning. The homepage and its registration picker receive only the next four, with the existing next-two registration opening rules. Dates beyond the public horizon are labelled admin-only in the organizer picker. Local operations replenish the horizon without replacing edits or cancellations; production scheduling remains pending.

Announcements amendment: authenticated organizers can post, edit, hide and delete plain-text announcements at /admin/announcements. The homepage cycles through up to five published announcements, newest first, and omits the section when empty. Visitors can pause and navigate manually; reduced-motion preferences disable autoplay by default. UI labels are bilingual; messages appear as written. Announcements do not send email.

16 October recipe photo amendment: one optional image per recipe, automatically used as cover, with replacement, deletion and accessible description editing. This supersedes multiple-image/ordering requirements for recipes. Existing multi-photo recipes remain intact until explicit replacement/deletion. No deployment.

Admin increment: local shared organizer login, editable registration/waiting lists, gathering date/venue/capacity edits and cancellation, contacted-person promotion, and immediate recipe/photo publication are implemented. For special dates, registration always closes on the latest preceding Saturday at 16:00; automatic promotion stops at gathering-day midnight, and contacted-person manual promotion is allowed on that day before 19:00. See ADMIN.md. Production access and password-reset email remain disabled/pending.

Meal-allocation decision: freeze the confirmed participant count, including confirmed volunteers, at the Saturday 16:00 cutoff. Undecided and waiting-list participants reserve no meal. Local automatic FIFO promotion through Sunday is implemented within this ceiling; Monday manual actions and production scheduling remain pending. See WAITING_LIST.md.

Registration-window amendment: only the next two gatherings accept new public registrations. Later gray gatherings open at 00:00 Europe/Amsterdam on the day after the occurrence two dinners earlier (23 November opens 27 October; 7 December opens 10 November). This supersedes the earlier statement that gray styling adds no opening restriction. Saturday cutoff, cancellations and role/capacity rules still apply. Existing registrations are preserved; undecided confirmations also respect opening dates.

Retention amendment: “one/seven days after the gathering” means elapsed +24 hours / +7×24 hours from scheduled dinner end, also for cancelled gatherings. Local cleanup deletes participant rows and linked credentials/email intents rather than retaining potentially linkable histories. See PRIVACY_CLEANUP.md; production scheduling remains pending.

Registration amendment: management links expire when dinner ends; public registration offers an optional undecided choice; confirmed and waiting-list volunteers may access the private coordination invitation. These choices do not alter capacity, deadlines or meal allocation. See REGISTRATION.md.

Design amendment: adopt the designer's visual style while preserving all functional requirements. Confirmed default venue is V39, Veemarktstraat 39, 5038 CT Tilburg; primary contact is tilburg@goesvegan.nl. See DESIGN_ADAPTATION.md for scope and implementation details.

Organizer amendment, 14 October 2026: show four upcoming gatherings: first two dates in normal styling, following two dates in muted gray; default total capacity is 30 people including confirmed volunteers. Per-event overrides remain supported. Gray styling does not change deadlines. Calendar previews remain unavailable for registration until venue setup is complete.

This is the editable source of truth for the 20-page technical specification. Any unresolved deployment capability must be verified before production.

## 01. Executive summary and scope

Tilburg Goes Vegan (TGV) is a compact bilingual website for recurring community vegan dinners in Tilburg, Netherlands. The application manages event discovery, registration, chef and helper-chef participation, waiting lists, transactional email, published recipes and organizer administration. It does not process online payments, manage groceries or replace the organizers’ separate Excel attendance/payment sheet.
Primary outcome: a secure, accessible, maintainable, low-cost website with predictable event operations. Prioritize correctness of capacity, deadlines, notification delivery and personal-data deletion over decorative features.
Audience: organizers, contributors, reviewers and Codex implementation agents. This document records agreed product requirements; any unverified infrastructure capability is explicitly a validation item rather than a promise.

## 02. Project constraints and decisions

Technology: SvelteKit with TypeScript, Tailwind CSS custom components, Cloudflare Workers hosting, Cloudflare D1 SQLite, Drizzle ORM and Drizzle Kit migrations, Cloudflare R2 for published images and private database backups, Zod validation and SvelteKit form actions. Cloudflare Web Analytics supplies privacy-oriented traffic statistics.
No shadcn UI. No participant accounts. No online payments. No participant export. No automated shopping lists or chef course selection. A single shared organizer login is accepted, with password reset via the primary organizer email.
Language: English and Dutch. Browser language selects initial language with English fallback; a manually selected language persists. Recipe content is not automatically translated.

## 03. Public information architecture

Homepage sections: introduction and purpose; how the dinners work; next four gatherings with registration status; volunteering; dish showcase carousel; recipes link; contact/social channels; privacy and legal footer. Individual gathering pages explain schedule, price, location, role options and registration rules.
Additional routes: /events/[slug], /registration/manage/[token], /recipes, /recipes/[slug], /privacy, /admin/login, /admin, /admin/events, /admin/registrations, /admin/recipes, /admin/email-failures and password-reset pages. Route names are proposed implementation conventions, not externally promised URLs.
Use semantic HTML, keyboard-accessible controls, meaningful image alt text, visible form errors and mobile-first layout.

## 04. Visual design and localization

Design should reflect the existing TGV logo: warm, welcoming and community-oriented. Proposed palette: cream #FFF9E9, deep green #145E24, leaf green #82B33D, pink #E90083 and yellow #FFEC18. Ensure WCAG-appropriate contrast for body text and controls; decorative colors should not carry meaning alone.
Provide localized UI strings, validation errors, email templates and privacy notice in English and Dutch. Store registration language and use it for transactional emails. User language choice overrides browser detection and persists using a minimal preference mechanism. Content supplied as recipes and showcases remains in its original language.
Avoid publishing WhatsApp coordination invitation links in public page markup or unprotected responses.

## 05. Gathering schedule and lifecycle

First gathering: Monday 26 October 2026; recur every 14 days in Europe/Amsterdam. Automatically maintain four future gathering records, preserving individual changes. Normal schedule: chefs arrive 17:00; other guests arrive 18:00 for socializing, games and pool; dinner 19:00–22:00.
Each gathering has its own venue, description, capacity, registration cutoff, status and registration records. Defaults are configurable and copied into new gatherings; changing a default does not silently mutate existing gatherings. Event cancellation preserves history, marks the event cancelled and triggers notification to registered participants.
Generation must be idempotent and not recreate cancelled occurrences or override organizer edits.

## 06. Venue and capacity configuration

Store a default venue and allow per-event override. On a venue change, notify confirmed and waiting-list participants; consider undecided participants too if their event information would be affected. Display the effective venue in public event pages and reminders.
Store default total participant capacity and per-event override. All confirmed chefs, helper chefs and paying guests occupy a place. Undecided and waiting-list participants do not. Capacity reductions cannot silently remove confirmed participants; reject invalid reductions or require explicit organizer resolution.
Public availability displays status labels only: Places available below 80% occupancy; Almost full at 80% to below 100%; Waiting list at 100%; Registration closed after cutoff; Cancelled if cancelled. Do not show numerical attendee counts.

## 07. Roles and registration form

Roles: Guest (€7), Helper chef (€7, maximum three), Chef (free, maximum three). Volunteer roles count toward total capacity. Chef slots are not assigned by starter/main/dessert in the website; course selection, ingredients, budget and coordination take place through WhatsApp. There is no prior-attendance gate and no automatic WhatsApp membership check.
Form fields: required full name, email and role; optional dietary requirements/allergies and comments. Require clear explicit consent for sensitive dietary information where applicable, separate from the main registration action. One active registration per normalized email per event; use server-side enforcement and database constraints where feasible.
Successful volunteer registrations receive the private coordination invite on the success page, in confirmation email and via their private management link. Never reveal it before successful registration.
Payment is collected on site before dinner: €7 for guests and helper chefs, free for chefs. Organizers track payments and attendance in a separate Excel file; the website has no online payments or exports.

## 08. Registration state machine

Registration statuses: confirmed, undecided, waiting_list and cancelled. New registration becomes confirmed if the requested role and total capacity are available before the cutoff; otherwise waiting-list where eligible. Undecided does not reserve a meal or seat. Organizer approval is required for role changes and must recheck limits.
Permitted transitions: undecided -> confirmed (before cutoff and subject to capacity), undecided -> cancelled, confirmed -> cancelled, waiting_list -> confirmed (promotion), waiting_list -> cancelled. Organizer-managed exceptional changes must be audited. Reject stale requests or resolve conflicts transactionally.
An opaque, unguessable management token provides account-free access to the participant’s own record; store only a hash of the token and protect it from referrer leakage and logging.

## 09. Deadlines and waiting list

Saturday before each Monday event: undecided reminder at 10:00, then public registration and undecided confirmation cutoff at 16:00, Europe/Amsterdam. Meal allocation is fixed at cutoff. Participant cancellations close at the same cutoff; dietary changes after cutoff warn the participant and notify organizers.
Waiting list is first-come-first-served. Automatic promotion after a cancellation is permitted through Sunday, but must never exceed the Saturday meal allocation. On Monday, promotions are manual only: organizer contacts the next eligible person, then confirms the promotion by 19:00. No public new registrations after Saturday cutoff even if places open.
Enforce deadlines in server actions independently of cron; a delayed job must not reopen registration or over-allocate meals.

## 10. Participant communications

Send registration confirmation, waiting-list placement/promotion, cancellation and management-link emails. Send a Sunday 18:00 local reminder to confirmed participants containing effective venue, event schedule, payment instructions and private management link. Send Saturday 10:00 reminder to undecided participants.
Notify organizers of new chef/helper-chef signups, volunteer cancellations, late dietary changes and Monday vacancies requiring manual attention. Notify confirmed and waiting-list participants of venue changes. Notify all registered participants when an event is cancelled. Do not notify organizers for every ordinary guest signup.
Email language follows participant’s stored language. Delivery must be retryable, logged and idempotent; admin can view failures and retry.

## 11. Recipes and dish showcase

Organizers publish recipes with title, optional description, course category (starter/main/dessert), ingredients with quantities, preparation steps, multiple photos and optional chef credit. Recipe listing supports search and category filtering. Recipe content remains in its authored language, independent of website UI language.
The homepage carousel includes all published dishes, including simple showcases with no full recipe, ordered newest first. Dishes and recipes do not need association with a gathering. Multiple images support cover selection and manual image ordering. Only organizers can create, edit or publish content. Saving publishes immediately; no draft workflow.
Store optimized public image variants in R2 and retain original image copies outside the website under organizer responsibility.

## 12. Admin experience and permissions

Single shared organizer account with email/password; no 2FA by current decision. Use secure password hashing, rate limiting, secure HTTP-only cookies, CSRF-aware form handling and server-side access checks. Sessions expire at browser-session end. Password reset uses a single-use link valid for 30 minutes sent to the primary organizer address; reset invalidates active sessions.
Dashboard allows event creation/edit/cancellation, default venue/capacity settings, participant registration and waitlist review, Monday manual promotions, role-change approval, recipes/images, notification recipient configuration and failed-email retries.
Primary organizer email is required; additional recipients optional. Send organizer alerts individually or using BCC so addresses are not exposed.

## 13. Relational database model

Recommended D1 tables: settings, venues, events, registrations, registration_tokens, admin_users, admin_sessions, password_reset_tokens, recipes, recipe_ingredients, recipe_steps, dishes, media_assets, dish_media, recipe_media, email_outbox, email_attempts, audit_events, scheduled_job_runs and privacy_cleanup_runs.
Core relations: event has many registrations; venue may be default or overridden by event; recipe and dish have ordered media links; outbox messages reference event/registration where appropriate; audit events reference administrative actions without duplicating sensitive dietary details.
Prefer integer timestamps (UTC milliseconds) or ISO UTC strings consistently. Store Europe/Amsterdam as event timezone. Normalize email for uniqueness; use surrogate IDs (ULID/UUID) and explicit foreign keys. Sensitive text is excluded from audit logs.

## 14. Schema constraints and concurrency

Key constraints: unique event occurrence date (or recurrence key); unique active event/email registration via a normalized-email strategy that supports cancelled historical records; role slot and capacity limits enforced in a write transaction or equivalent serialized D1 write path; unique outbox idempotency key; unique cron operation per event/trigger.
D1 SQLite has specific transaction and binding limitations; validate atomic multi-statement behavior using the deployed Workers/D1 APIs. Do not assume an ordinary application-side count followed by insert is concurrency safe.
Create indexes for registrations(event_id,status,created_at), registrations(event_id,email_normalized), events(starts_at,status), email_outbox(status,next_attempt_at) and scheduled jobs due time. Treat sensitive-data retention as a schema-level design concern.

## 15. Scheduling and idempotency

One hourly Cloudflare Workers Cron Trigger is the baseline scheduler. It maintains four upcoming events, processes due notifications, checks event deadlines and retention, and initiates database backups. The cron frequency is hourly, so exact 10:00, 16:00 and 18:00 behavior depends on running at those hours in Europe/Amsterdam; convert to UTC carefully for DST.
Persist idempotency keys for each event and notification type. Email sends must be deduplicated even if cron retries. Never rely exclusively on cron for public registration deadlines or waitlist state. Make job failures visible in admin and retry safely.
Cloudflare runtime limits, SMTP transport support, D1 export and R2 backup mechanisms require a deployment spike before final implementation.

## 16. Email transport and reliability

Use the existing TGV SMTP mailbox as the desired sender. Configure credentials as Cloudflare deployment secrets, not editable through the admin dashboard. Check whether the chosen SMTP transport supports outbound Workers networking and provider requirements on ports 465/587. Port 25 is unsuitable.
Implement an email outbox: create message intent in the same logical operation as a registration change, assign unique idempotency key, attempt delivery, record provider response and retry with bounded exponential backoff. Provide admin failure view and manual retry.
If direct SMTP is not compatible, pause for organizer approval of an alternative transport. Do not silently change provider or claim delivery without confirmation.

## 17. Privacy, consent and retention

GDPR/AVG: privacy notice in English and Dutch for organizer/legal review. Explain controller identity, purposes, lawful bases, processors, cross-border transfers where relevant, retention, contact, rights and complaints to Autoriteit Persoonsgegevens. Dietary/allergy information may be special-category data and requires appropriate Article 9 condition, with separate explicit consent proposed.
Delete dietary information one day after the gathering; delete or irreversibly anonymize name, email and general registration comments seven days after the gathering. Apply analogous rules to cancelled events based on scheduled event date, subject to justified exceptional handling. Preserve only genuinely anonymous statistics and event details.
Personal-data deletion must account for email copies, backups, logs and the separate organizer-maintained Excel sheet. A 30-day backup retention creates delayed physical deletion; restore must immediately reapply expired-data cleanup. No claim of complete deletion from every external system without verification.

## 18. Security and operational resilience

Protect admin and participant endpoints against enumeration, brute force, CSRF, XSS, injection and replay. Hash passwords with a Workers-compatible, appropriately costed algorithm. Store secrets in environment bindings; do not commit credentials or WhatsApp invite links. Apply least-privilege R2 and D1 access, CSP and security headers, rate limits and file-upload validation.
R2 recipe photos are not separately backed up by project decision; organizers retain originals. D1 backups target private R2 daily with 30-day retention, monitoring and periodic restore testing, but feasibility of D1 export in the chosen execution environment must be proven. Do not expose backup objects publicly.
Provide structured, privacy-minimized logs and an incident response checklist for organizers.

## 19. Testing and acceptance criteria

Automated tests must cover 14-day recurrence across DST; next-four generation and cancellation exceptions; role slots and total capacity under concurrent signups; 80% public status boundary; Saturday cutoff; undecided state; waitlist ordering and Saturday meal allocation; Sunday-to-Monday promotion switch; organizer manual Monday cutoff; venue-change notifications; duplicate-email prevention; language choice; dietary consent; retention deletion; token expiration; email retries and idempotency.
Use unit tests for pure business rules, integration tests against local D1 for schema and transactions, and browser end-to-end tests for registration, admin and mobile accessibility. Include failure injection for SMTP and cron reruns.
Acceptance requires passing tests, verified backup restore, secrets configured, bilingual privacy notice reviewed and organizer approval of final content.

## 20. Implementation plan and open questions

Phase 0: verify Cloudflare free-tier limits, D1 transaction semantics, SMTP transport, scheduled execution and backup/export feasibility. Phase 1: scaffold SvelteKit, Tailwind, Drizzle, CI and localization. Phase 2: schema and event generation. Phase 3: registration state machine and management links. Phase 4: emails, cron and waitlist. Phase 5: admin, recipes and R2 media. Phase 6: privacy cleanup, analytics, accessibility and launch checks.
Open decisions: additional organizer recipients; approved WhatsApp invite URL; official privacy-controller contact details; SMTP configuration; detailed cancellation-event edge cases; domain and deployment credentials.
Do not fabricate these values. Use placeholders in development, document decisions in CHANGELOG and request organizer confirmation before production launch.

## Organizer gathering view (14 October 2026)

Gatherings and their registrations/waiting list share one organizer screen. Default to the earliest scheduled gathering that has not ended; a selector includes recent gatherings until identity retention expires. Show description, location, counts and an edit disclosure, then compact participant disclosures ordered confirmed, waiting list, undecided, no-show, cancelled; preserve FIFO order within each status. Status text accompanies contrasting colors. Name/email/role/comments edits retain server validation and optimistic versions.

Organizers can add one-off gatherings with an immutable special occurrence key; this does not move the recurring anchor. Saturday 16:00 and actual preceding-dinner opening rules still apply. Name-only surprise guests are organizer-only walk-ins without participant email, private token or email intents. They count toward total capacity and frozen meals. An explicit extra-seat/meal acknowledgement and nonempty reason permits an atomic increase of that gathering’s capacity/meal ceiling only; global defaults and volunteer limits stay unchanged. Waiting-list priority remains until manual promotion closes at 19:00 on gathering day. Confirmed participants can be marked No-show from dinner start until seven days after dinner ends. No-show is distinct from cancellation and releases the confirmed place; fixed meal allocation is preserved.

Organizer budget display amendment: show the live planning budget beside the confirmed participant chip, at €2 starter / €3 main / €2 dessert for every confirmed participant, including all volunteer roles and organizer-entered guests. No three-person subtraction. It is a planning estimate, not collected revenue; the existing free-chef price and fixed meal allocation do not change. No participant course assignment or payment processing is introduced.

15 October amendment: organizer status dropdowns save immediately and support reversal under existing capacity, meal, role, waiting-list and deadline constraints. Participant heading counts confirmed people, excluding waiting/undecided/cancelled/absent records. On-site payment checkbox and editable amount may be corrected while identity records exist (including after 19:00), and follow seven-day deletion; this replaces the prior separate-sheet-only payment tracking restriction for these fields. No online payment processing or export.

Group booking decision: collect additional guests excluding the registrant; the registrant's role applies only to themselves and additional guests pay €7 each. Reserve/wait-list the complete group atomically. Capacity, meals, availability and course budgets count every group member; chef/helper limits count lead registrants only. Cancel/status changes apply to the whole group. Additional people have no separate emails, accounts or private links.

Chef-expense amendment, 15 October: chefs buy ingredients with their own money and are reimbursed for actual costs. Replace organizer Free labels with actual-cost/reimbursement controls. Show received money, actual chef costs, reimbursement outstanding and balance after costs; planned €2/€3/€2 course budgets remain estimates. Record reimbursements separately so cost corrections do not silently rewrite past payouts. Costs/payments on cancelled/no-show records remain included until privacy deletion. No online payments, course assignments or permanent accounting history.

Organizer gathering-dietary amendment: organizers may record additional unlinked allergen/preparation requirements from external polls with confirmation that the people concerned agreed to dinner-organizing use. These supplement, never overwrite, confirmed website submissions and follow scheduled-end +24h dietary deletion, also for cancelled gatherings.

Quick-add amendment: organizer Add person uses name, additional guests (default 0), and source (WhatsApp by default, or Unannounced). No manual override reason/checkbox is required in this flow. Adding a party accommodates its full size by atomically increasing only that gathering's capacity and fixed meal ceiling if needed, including after public registration closes. Waiting-list priority before the existing 19:00 promotion boundary, event-end limits, idempotency and privacy retention remain unchanged.

Organizer role amendment: quick-add supports Guest, Helper chef and Chef from WhatsApp/unannounced sources. The role applies to the named lead only; additional guests remain paying guests. Shared maximum three chef/three helper slots include website and organizer entries. Organizer chefs use the same actual-cost/reimbursement bookkeeping; no email/private token is fabricated.

Status amendment: Confirmed indicates a retained booking, not attendance. No-show is available from 00:00 Europe/Amsterdam on the gathering date (through identity retention), rather than dinner start. No-show rows show unpaid contribution remaining (whole party, chef lead free, subtract recorded payments) instead of Paid controls. Cancelled rows hide financial controls without deleting stored money. Existing undecided bookings remain visible before Saturday cutoff, but organizers cannot newly choose Undecided; remaining undecided bookings are cancelled at cutoff with idempotent queued notifications. New waiting-list selections require full gathering capacity; existing waiting-list records remain identifiable and promotion rules are unchanged. The main list contains confirmed/existing undecided records; waiting-list, no-show and cancelled entries have separate groups below.

Budget correction: estimated course budgets use max(0, confirmed people - 3) times EUR 2/3/2 (starter/main/dessert), total max(0,n-3)*7. This supersedes the earlier all-people-without-deduction estimate. The deduction is a fixed three places per the supplied table; recorded payments and actual-cost balance remain independent.

Payment preview amendment: the organizer gathering participant-count chip opens a centered bilingual dialog with a dummy QR illustration. This preview has no payment destination or payment processing. Real online payments require a separate product decision.

The organizer budget copy includes the gathering's reported allergen names and aggregated dietary details when present, in the selected interface language.

Announcement ordering amendment: organizers edit a display-order number alongside title and message. Lower numbers appear first in the homepage carousel and organizer list; equal positions retain newest-publication ordering.

Recipe navigation includes client-side fuzzy title search over the loaded organizer list (up to 100 recipes), with a compact search field and add button. Matching recipe title letters are highlighted. Announcements show the add form directly, with a new-announcement link when editing.

Public recipe search uses the same fuzzy title matching and highlight component as organizer recipes. It updates while typing and combines with course filtering over the 100 most recent loaded recipes.

Announcement carousel controls sit below the card. Cycling pauses while hovered or keyboard-focused, while the explicit play/pause control and reduced-motion preference remain supported.

SEO amendment (24 November 2026): the confirmed public origin is https://www.tilburggoesvegan.nl. Public Dutch and English pages use /nl/ and /en/, with URL-authoritative language, canonical/hreflang, social metadata, Organization/Recipe/Event JSON-LD, public gathering detail pages, sitemap and robots routes. Organizers edit page descriptions per language in Overview and recipe descriptions in the recipe editor. Non-production remains noindex. See SEO.md.

Pantry stock import (2 December 2026): 74 supplied items, four inventory sections, tbsp/cubes/bulbs alongside existing units, and optional packaging notes (up to 100 characters), included in the WhatsApp copy. Migration preserves edited or counted entries and custom items.

9 December 2026: staging review adds organizer-managed plain-text blog posts (title slug, excerpt, paragraph body, optional author/SEO description, drafts/publication, versioned editing/deletion). No seeded posts or automatic translation. Public /nl/blog and /en/blog list published posts; homepage shows latest three and an empty introduction until posts exist. Blog details use localized links and BlogPosting metadata. Homepage recipe carousel reads actual published recipes. Bilingual /faq explains community dining, no takeaway, optional guest cooking and current registration rules. Keep this release in staging until explicit production approval. Additive blog_posts table contains public editorial content only; no participant data or messages.

9 December clarification: participants choose roles through the community poll; organizers set/check Main Chef requirements rather than assign roles. Public signup remains Guest/Helper chef only. Public copy must distinguish the cooking team (17:00) from guests (dinner 19:00, optional social arrival 18:00), avoiding the implication that all attendees cook. Staging only.

9 December washing-up clarification: guests share the washing-up. After the main course a few people help wash dishes; dessert is served once that is finished. Another small group helps after dessert. Explain this warmly in both FAQ languages, separately from the cooking role. Staging only.

9 December blog photo increment: one optional cropped WebP cover per post, with replacement, deletion and alt text. Reuse local 4:3 crop/zoom and optimized full/thumbnail variants; store blog_media references separately under blogs/ R2 keys. Protect draft image previews with organizer authentication and expose public images only while the post is published, without browser caching. Version-check photo writes; preserve cleanup metadata for retry on R2 deletion failures. Whole blog cards link to the post, with the image on the right, and article photos sit below the title/intro. Shared public header includes Blog/FAQ in both languages and on mobile. Staging only.

9 December mobile recipe presentation: use a compact top toolbar with the recipes back link left and NL/EN right, followed immediately by the recipe photo before the title/details. Remove the large top section spacing. Keep the desktop recipe layout and shared desktop header unchanged.

10 December 2026 recipe layout: full-width desktop intro with recipe title/author/metadata left and photos right, occupying the first viewport where content permits; photo-first stacked mobile intro and existing compact back/language toolbar. Add a jump-to-recipe anchor. Main cooking content uses ingredients left and preparation right on desktop, stacked on mobile, preserving stamps, highlights, portions, linked notes, nutrition, click-to-load tutorials and Cook Mode. Show all existing saved recipe photos in a carousel, advancing every six seconds with pause/previous/next controls; pause on hover/focus/background and respect reduced motion. Ingredient disclosure is user-controlled, preserves checked items, and offers an inline collapse/keep-open choice when all are checked. Note backlinks reopen ingredients. The agreed single-photo admin workflow remains unchanged. Staging review only.

Readable payment references (local-only amendment): actual bank descriptions now use TGV-7K4M-AB, with four random unambiguous characters and an ordered letter pair. Migrations 0030/0031 use one non-identifying counter and transactional allocation; legacy references remain accepted. Admin row numbers were replaced by the actual reference. No new participant data or retention changes; no push/deployment. See PAYMENTS.md.

Local manual-payment-review amendment: the organizer can explicitly link a mistyped bank reference and record the actual amount after checking bunq. Partial receipts remain unconfirmed; approved excess is excluded from course budgets. Migration 0032 adds unique bank-reference aliases and cascading payment-review restore snapshots, retained only with the registration (+7 days). Undo is versioned, restores previous paid/booking state and removes unsent confirmation intents; sent-message/refund/cancellation guards remain. Saturday 16:30 is now a warning/recommendation, as explicitly requested, not a blocking deadline. CSV drag/drop and compact date/export help remain client-side. See PAYMENTS.md; local only.

Local team-capacity clarification: within 30 total places, reserve 3 Main Chef and 3 Helper Chef lead places; 24 places remain for guests. Accompanying people always consume guest places. Public atomic admission holds both role pools, permits helpers after guest places fill, and continues to cap each team role at 3. Main Chef signup stays private/admin-mediated. Unfilled team places are not actual attendees. Full and quick forms expose the remaining eligible role, and the admin shows the allocation. This supersedes holding only Main Chef places in the earlier pilot increment; legacy production behavior is unchanged.

Public signup now requests an optional first name (Voornaam / First name), for both full and date-specific forms. Store a missing name as an empty string, without inferring one from email. Email remains required. Organizer lists and notifications show a neutral missing-name label; participant greetings omit the name naturally. Existing stored names remain unchanged.

Public Helper Chef signups require a nonempty first name and zero accompanying guests, in both full and quick forms and at the registration service boundary. Invitees register separately. Guest first names remain optional and guest group bookings remain available. Existing bookings are not rewritten.
