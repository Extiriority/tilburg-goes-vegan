# Items requiring organizer or technical confirmation

Payment pilot: agree late/buffer payment handling, confirm the destination and group-payment behavior, choose the pilot dinner/capacity/reviewer, and confirm chef extra-guest/refund handling before enabling chef group edits. Existing +24h dietary/+7-day identity retention remains. See PAYMENTS.md.

Resolved special-date policy: Saturday 16:00 registration cutoff; automatic promotion ends at gathering-day midnight; contacted-person manual promotion on gathering day before 19:00. The organizer approved the local shared admin login for tilburg@goesvegan.nl. Production password/reset/runtime parameters remain launch checks. See ADMIN.md.

Resolved meal-allocation algorithm: confirmed participants at Saturday cutoff, including volunteers. FIFO promotion selects the earliest role-eligible participant, with ID as a deterministic timestamp tie-breaker. Contacted-person confirmation is implemented in the local authenticated admin panel. See WAITING_LIST.md.

Resolved retention anchor: scheduled dinner end, elapsed UTC +24 hours / +7×24 hours, including cancelled gatherings. See PRIVACY_CLEANUP.md.

 additional organizer recipients; approved WhatsApp invite URL; official privacy-controller contact details; SMTP configuration; detailed cancellation-event edge cases; domain and deployment credentials.


## Validation spikes

- Verify Cloudflare Workers SMTP compatibility with existing mailbox.
- Verify D1 backup/export from scheduled Worker and private R2 upload.
- Verify atomic registration updates and unique active email enforcement.
- Verify cron execution and DST behavior for Netherlands local deadlines.

Resolved organizer guest/attendance decisions: allow an explicit organizer override for extra seats/meals; require an acknowledgement and reason and increase only that gathering’s limits atomically. Keep public signup email-required. Add a distinct No-show attendance status, available from dinner start through identity retention. Name-only guests share seven-day cleanup and have no email/private link. The unified view groups by status and preserves FIFO within each group.

Pending organizer workflow clarification: which fields are maintained in the Google Docs participant list, how paid/unpaid and attendance are marked, who updates them, and how duplicate website/WhatsApp entries are reconciled. Generic organizer Add person and unified counts are available; no payment-status fields or document import have been added yet. Any payment tracking must remain on-site administration, with no online payments or export.

Resolved 15 October: payment checkbox/amount corrections remain available while identity data exists, including after 19:00. Status restoration preserves existing limits and waiting-list contact rules. Additional-guests field excludes the registrant; extras are €7 guests, role applies to the lead only, and group confirmation/wait-list status is atomic. Remaining document workflow/import questions are not resolved by this slice.

Resolved 15 October: chefs pay first and are reimbursed for actual ingredient costs. The budget is an estimate; the gathering's recorded balance is actual received payments minus actual chef costs, with outstanding reimbursement and cash shown separately. Long-term accounting/export and document workflow remain outside this increment.

Resolved: additional organizer-entered dietary reports supplement website reports at gathering level, with confirmation of participant agreement and +24h deletion. Empty-state wording is No allergens reported (mobile No reports), not an allergy-free claim.

Resolved: Add person defaults to WhatsApp with an Unannounced alternative. The quick-add flow no longer asks for override reasons or an extra acknowledgement. Organizer addition accommodates the whole party atomically; existing waiting-list priority remains unchanged.

Resolved status refinements: no-show from gathering-day midnight; no new organizer undecided selections; auto-cancel undecided at Saturday 16:00; only offer new waiting-list status at full capacity. Existing capacity/contact/meal rules still govern restoring Confirmed.

Resolved 24 November 2026: public hostname www.tilburggoesvegan.nl, public language prefixes /nl/ and /en/. Domain delegation, production activation and Search Console ownership remain launch steps.

9 December clarification: participants choose roles through the community poll; organizers set/check Main Chef requirements rather than assign roles. Public signup remains Guest/Helper chef only. Public copy must distinguish the cooking team (17:00) from guests (dinner 19:00, optional social arrival 18:00), avoiding the implication that all attendees cook. Staging only.

Local reservation increment (feature/payment-solution): the January 4 local pilot is connected to full and exact-date quick signup. One atomic transaction stores the party, hash-only management credential, opaque payment reference and reservation intent. Pending and confirmed pilot bookings occupy seats; only organizer bank review confirms payment. Pilot messages remain queued locally and are excluded from both delivery claimers; no production/staging activation. No participant bank identity or raw CSV is stored. Existing +24h dietary and +7-day identity/payment deletion remain. Refund completion, bank-checked unpaid cancellation, final meal allocation/closing summary, mail delivery and chef conversion still need separate implementation/review before launch. See PAYMENTS.md.

Readable payment references (local-only amendment): actual bank descriptions now use TGV-7K4M-AB, with four random unambiguous characters and an ordered letter pair. Migrations 0030/0031 use one non-identifying counter and transactional allocation; legacy references remain accepted. Admin row numbers were replaced by the actual reference. No new participant data or retention changes; no push/deployment. See PAYMENTS.md.

Local manual-payment-review amendment: the organizer can explicitly link a mistyped bank reference and record the actual amount after checking bunq. Partial receipts remain unconfirmed; approved excess is excluded from course budgets. Migration 0032 adds unique bank-reference aliases and cascading payment-review restore snapshots, retained only with the registration (+7 days). Undo is versioned, restores previous paid/booking state and removes unsent confirmation intents; sent-message/refund/cancellation guards remain. Saturday 16:30 is now a warning/recommendation, as explicitly requested, not a blocking deadline. CSV drag/drop and compact date/export help remain client-side. See PAYMENTS.md; local only.

Local team-capacity clarification: within 30 total places, reserve 3 Main Chef and 3 Helper Chef lead places; 24 places remain for guests. Accompanying people always consume guest places. Public atomic admission holds both role pools, permits helpers after guest places fill, and continues to cap each team role at 3. Main Chef signup stays private/admin-mediated. Unfilled team places are not actual attendees. Full and quick forms expose the remaining eligible role, and the admin shows the allocation. This supersedes holding only Main Chef places in the earlier pilot increment; legacy production behavior is unchanged.
