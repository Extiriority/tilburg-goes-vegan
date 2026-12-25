# Privacy and retention

Local payment foundation: CSV remains in the admin browser; upload only approved opaque references, cents and versions. Do not log or persist bank statements, IBANs, payer names or free bank descriptions. Payment rows cascade with participant deletion at scheduled end +7 days. The handover’s seven-month wording is not adopted. See PAYMENTS.md.

18 December: signup/cancellation alerts remain dietary-free; dietary email stays limited to the existing registration-closing summary and its +24h deletion rule. Signed form-age/honeypot checks store no new personal data. Blog inline photos use the same private-draft and metadata-stripping rules as covers.

6 December 2026 consent presentation: use a centered native modal with readable typography, a dimmed background, keyboard focus and equally prominent Allow/Decline controls that remain visible on small screens. With no saved choice, keep it open until an explicit choice; do not dismiss on scrolling, backdrop clicks or Escape. Allow the privacy notice to be read without choosing, then show the prompt again on other public pages. Preserve existing choices, 180-day expiry, DNT/GPC, route/environment gates and later withdrawal through the footer preferences control. No tracking starts before consent.

5 December 2026: add confirmed names/roles/extra-guest counts to future closing summaries only. Do not resend the already-delivered 7 December summary. Existing private organizer access and scheduled-end +24h deletion still apply.

Registration-closing summary (3 December 2026): after cutoff expiry, meal allocation and waiting-list processing, queue one event-level registration_summary intent per configured organizer. Recheck both request/database clocks, scheduled event and cutoff; catch up only before dinner starts. Render current counts at sending (confirmed seats/roles including extra guests and organizer additions, website booking/waiting/reminder/cancelled totals, frozen meal allocation), deduplicated confirmed dietary reports plus gathering reports, event/venue and an admin link. Include a separate confirmed-name list with roles and extra-guest counts (including organizer additions), without emails, comments or management credentials. Keep dietary reports combined in their own section, not associated with individual names; free dietary text may still identify someone. Never persist rendered bodies/dietary text in outbox/audit/logs. Recheck current organizer access and event status before sending. Dietary-summary intents/attempts expire at dinner end +24h; organizers must also delete mailbox copies by then. Subsequent changes use existing cancellation/late-dietary alerts, not a second summary.

Cancellation email amendment (3 December 2026): all participant cancellations, including guests and waiting-list/reminder-only bookings, queue an idempotent organizer_cancellation alert to the configured organizers. Apply to private-link and admin cancellations. Include current contact details, role/status, extra guests and optional general notes; exclude dietary fields and private management tokens. Reply goes to the participant. Keep existing dinner-day vacancy handling and linked outbox deletion/retention. Name-only walk-ins have no participant email flow.

3 December 2026 registration amendment: public signup offers Guest and Helper chef only; reject Main Chef at the public server validation boundary. Main Chefs must have attended once and joined the private WhatsApp community, where assignments are arranged and then recorded by organizers. No automatic attendance/membership verification or participant accounts. Queue one idempotent organizer_signup alert per new registration (including waitlist/reminder-only), replacing the initial volunteer-only alert. Include current name, email, role, status, extra guest count and optional general comments, never dietary fields or management tokens. Keep existing cancellation/promotion alerts. Include the configured private community invitation in confirmed/waitlisted participant emails for all roles, with a labelled HTML link; never commit the invitation or expose it in public markup. Organizer mailbox copies require manual deletion by dinner end +7 days; application cleanup still cascades outbox rows.

Matomo public page statistics are opt-in. The browser sends only the clean public URL, public title and required protocol fields directly to https://stats.noregt.com/matomo.php for site 2, using credentials:omit and no-referrer. The analytics server still receives IP/browser connection metadata; do not describe the collection as anonymous without checking server settings. No tracking cookies, client-generated visitor IDs, form values, queries, fragments, referrers, automatic click tracking or remote tracking scripts. Private/admin pages, 4xx/5xx pages and non-production never send analytics. Respect DNT/GPC. Allow/decline preferences expire after 180 days; withdrawal stops future tracking. Existing server-side analytics records require separate retention/deletion management by the Matomo administrator. See ANALYTICS.md.

The authenticated pantry stores shared ingredient names/amounts, not participant
or dietary reports. Its WhatsApp copy action writes only pantry information to
the organizer's clipboard, without contacting WhatsApp or sending a message.

Production operations call the existing privacy cleanup service every minute,
before processing reminders/email. Expiring public-write limiter keys contain
only time-window HMACs of client addresses and are removed after the window.
Password-reset links are hash-only, expire after 30 minutes and are removed
after use/expiry; consuming one invalidates all organizer sessions. Private
backup export/recovery procedures are documented in DEPLOYMENT.md; the organizer
approved 30-day backup expiry on 2 December 2026 and the bucket rule is enabled.

Organizers can permanently delete one participant from the gathering editor. The local database removes the registration or walk-in and all linked tokens, mutation receipts, attendance markers and outbox/attempt records. Gathering-wide counts, shared dietary reports and non-identifying audits are separate. Previously sent email, provider logs, backups and other external copies are not removed by this action.

Recipe YouTube tutorials render a local load button first. No YouTube iframe or remote thumbnail loads until the visitor chooses to load the tutorial. The resulting youtube-nocookie.com embed still connects to a third party; the bilingual UI and privacy page explain this.

The local organizer panel is authenticated, no-store and noindex. Admin queries omit identity after +7 days and dietary data after +24 hours even if cleanup is delayed. Dietary notes are view-only; organizer edits do not invent participant consent. Audits record action/event/admin only; no participant text or bearer credentials. Recipe image conversion strips original metadata before optimized variants are uploaded. See ADMIN.md for access and remaining production gates.

Confirmed 14 October 2026: count elapsed UTC time from scheduled dinner end, including cancelled gatherings: +24 hours dietary cleanup and +7×24 hours participant deletion. Local cleanup and an opt-in minute watcher are implemented; production scheduling and external-system deletion remain pending. See PRIVACY_CLEANUP.md.

GDPR/AVG: privacy notice in English and Dutch for organizer/legal review. Explain controller identity, purposes, lawful bases, processors, cross-border transfers where relevant, retention, contact, rights and complaints to Autoriteit Persoonsgegevens. Dietary/allergy information may be special-category data and requires appropriate Article 9 condition, with separate explicit consent proposed.
Delete dietary information one day after the gathering; delete or irreversibly anonymize name, email and general registration comments seven days after the gathering. Apply analogous rules to cancelled events based on scheduled event date, subject to justified exceptional handling. Preserve only genuinely anonymous statistics and event details.
Personal-data deletion must account for email copies, backups, logs and the separate organizer-maintained Excel sheet. A 30-day backup retention creates delayed physical deletion; restore must immediately reapply expired-data cleanup. No claim of complete deletion from every external system without verification.

## Operational checks

The homepage location card contacts Google Maps only after the visitor clicks “Show map”. Before that click it renders a local decorative placeholder with no Google Maps resources or preconnect. The address and external directions link remain available independently. The bilingual privacy notice explains this optional third-party map, IP sharing and possible Google cookies.

- Review privacy notice in English and Dutch before publication.
- Validate lawful basis and consent UX with the organizers.
- Purge dietary information at event + 1 day and identifiable registration data at event + 7 days.
- Ensure backup restores rerun expired-data cleanup.
- Document deletion in separate Excel and email systems.

Organizer-only walk-ins require only a name, with optional operational comments and an override reason when extra capacity/meals are acknowledged. They have no email, management token or email-outbox entry. Avoid putting dietary/allergy information in general comments or override reasons; consent-based dietary information belongs in the participant form. Walk-in identities/comments/override reasons are excluded from admin responses and deleted at scheduled dinner end +7×24 hours, including cancelled gatherings. No-show markers follow the same retention through registration deletion. Audit actions contain no guest names, notes or override reasons.

Group bookings store only the lead registrant's identity and the number of additional guests. On-site paid timestamp/amount (integer cents) is linked to that registration and removed at the same scheduled-end +7-day deadline, including cancelled gatherings; no payment history is copied to anonymous audit rows. Amount corrections stay available while the identity row exists. No card/bank details or payment-provider integration are collected.

Actual chef costs and reimbursement amounts are stored with the participant record and deleted at scheduled dinner end +7×24 hours, including cancelled gatherings. They are excluded from expired organizer responses and never copied to audit payloads. No receipt uploads, bank/card details or indefinite financial history are introduced.

Organizer dietary information is now shown at gathering level for confirmed bookings only, deduplicated and without registration identifiers or person-linked fields in the combined panel response. Free text can still identify someone; this is not guaranteed anonymization. Existing consent and +24h retention still apply.

Structured allergen choices reduce unnecessary free text; optional Other/preparation text instructs visitors not to include names or medical history. Gathering summaries show category presence, deduplicated details, no participant links/counts, and exclude non-confirmed bookings. This does not guarantee anonymity. Explicit consent and +24h dietary purge apply to the entire structured value, including legacy notes.

Organizer-entered external poll dietary requirements require explicit confirmation of participant agreement. Store them only at gathering level, without names or source-poll links. Cleanup deletes gathering_dietary at scheduled dinner end +24h including cancelled gatherings; queries hide expired data even before cleanup. Audit records contain only action, event and organizer IDs, not dietary text.

Quick-add source is a minimal category (WhatsApp or unannounced), without poll links, messages or extra contact data. It follows the walk-in identity's scheduled-end +7-day deletion. System accommodation reason contains only the source category.

Organizer chef roles and cost/reimbursement fields remain on walk_in_guests and are deleted with identity at scheduled dinner end +7 days. No email, receipt uploads or permanent financial history are introduced.

Blog photos follow recipe-style local image conversion and metadata stripping. One optional cover is stored under blogs/ keys with a separate blog_media link. Draft photo previews require organizer authentication; public image access rechecks publication and uses no-store so later unpublishing is respected. Deletion/replacement removes unreferenced variants; failed storage cleanup retains metadata for a later retry. No participant uploads or new tracking is introduced.

Local reservation increment (feature/payment-solution): the January 4 local pilot is connected to full and exact-date quick signup. One atomic transaction stores the party, hash-only management credential, opaque payment reference and reservation intent. Pending and confirmed pilot bookings occupy seats; only organizer bank review confirms payment. Pilot messages remain queued locally and are excluded from both delivery claimers; no production/staging activation. No participant bank identity or raw CSV is stored. Existing +24h dietary and +7-day identity/payment deletion remain. Refund completion, bank-checked unpaid cancellation, final meal allocation/closing summary, mail delivery and chef conversion still need separate implementation/review before launch. See PAYMENTS.md.

Readable payment references (local-only amendment): actual bank descriptions now use TGV-7K4M-AB, with four random unambiguous characters and an ordered letter pair. Migrations 0030/0031 use one non-identifying counter and transactional allocation; legacy references remain accepted. Admin row numbers were replaced by the actual reference. No new participant data or retention changes; no push/deployment. See PAYMENTS.md.

Local manual-payment-review amendment: the organizer can explicitly link a mistyped bank reference and record the actual amount after checking bunq. Partial receipts remain unconfirmed; approved excess is excluded from course budgets. Migration 0032 adds unique bank-reference aliases and cascading payment-review restore snapshots, retained only with the registration (+7 days). Undo is versioned, restores previous paid/booking state and removes unsent confirmation intents; sent-message/refund/cancellation guards remain. Saturday 16:30 is now a warning/recommendation, as explicitly requested, not a blocking deadline. CSV drag/drop and compact date/export help remain client-side. See PAYMENTS.md; local only.

Local team-capacity clarification: within 30 total places, reserve 3 Main Chef and 3 Helper Chef lead places; 24 places remain for guests. Accompanying people always consume guest places. Public atomic admission holds both role pools, permits helpers after guest places fill, and continues to cap each team role at 3. Main Chef signup stays private/admin-mediated. Unfilled team places are not actual attendees. Full and quick forms expose the remaining eligible role, and the admin shows the allocation. This supersedes holding only Main Chef places in the earlier pilot increment; legacy production behavior is unchanged.

Local quick-signup preference: explicit, default-off opt-in may store only name/email on the device for 90 days, with a Forget action and expiry removal on next visit. No dietary information, notes, bearer links or payment data. This browser preference is separate from unchanged server deletion deadlines; unavailable storage never blocks signup.
