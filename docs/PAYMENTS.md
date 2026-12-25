# Local bunq payment pilot — implementation status

User authorized implementation from TGV-Codex-Handover.md on feature/payment-solution,
local only. This amends the prior no-online-payments scope for this experimental
branch. Nothing is enabled in staging/production and no real payment or email has
been sent. The handover is a proposal, not proof of bank behavior.

## First tested increment

- Additive migration 0028 adds registration_payments, linked to a registration
  with cascading deletion. Unique opaque references, expected integer cents,
  received/refunded cents, payment state, version and verification timestamp.
- Expected amounts are snapshotted. A head chef alone costs zero; accompanying
  guests remain €7 each, matching the current group price. No chef group-edit
  workflow is enabled by this increment.
- Pure bunq URL builder contains only amount and reference. No bank request,
  browser return handling or automatic assertion of payment.
- CSV parses in a collapsible payment-review panel within the selected dinner
  at /admin/events?event=...#payments. The panel and approval action are
  development-only. /admin/payments redirects to the gathering view locally
  and remains 404 outside development. Headers explicitly map
  Date/Amount/Description, with comma/semicolon, BOM and quoted fields supported.
  Only exact positive amounts and references can become approval candidates.
- Duplicate references, partial/overpayments, cancelled bookings, unknown
  references, other events and outgoing transfers require review. No name matching.
  Header-only files warn and change nothing. Reimport of an approved match is a
  no-op; identical repeated rows remain exceptions.
- Approval sends only reference, expected amount, optimistic version and the
  organizer's bank-check assertion. Server rechecks organizer, event, registration
  role/party/version, state, expected amount and both clocks (from cutoff +30 min).
  Conditional updates + receipts are atomic; losing/stale batches roll back.
- Verified active paid places fund €2/€3/€2 course budgets. Exempt chefs add diners
  without revenue. Cancelled money is separate for review, not silently allocated.
- No raw statement, IBAN, counterparty name or full bank description is uploaded
  or persisted. Generic audit action contains event/admin only. Ledger rows
  cascade at existing identity deletion: seven elapsed days from scheduled end.
  Dietary retention remains +24h, not seven months.

## Connected local reservation increment

- Migration 0029 is applied locally. Only the existing January 4, 2027 dinner has
  payment_pilot=1. Default is zero, with no production/staging configuration change.
  The HTTP actions require development mode; the service refuses pilot signup
  unless the trusted caller explicitly enables it.
- Full signup and /nl/r/2027-01-04 (/en/r/2027-01-04) use the same validated,
  form-guarded action. Quick signup fixes the exact occurrence and provides an
  optional helper checkbox. Moved/missing/non-pilot dates never select another
  dinner. POST rechecks the date and submitted event. Quick views are no-store,
  noindex and unavailable outside development.
- One atomic batch inserts registration, token hash, unique opaque reference,
  snapshotted whole-party amount and reservation email intent. Retries reuse
  credentials/reference; collision retries are bounded and failed batches roll back.
  Helpers have three slots and three Main Chef seats remain reserved. Group
  capacity and opening/cutoff guards run inside the write with both clocks.
  Pilot signup offers neither undecided nor waiting-list admission.
- booking_state is the canonical payment lifecycle for new pilot records. The
  existing registrations.status=confirmed is a capacity projection so all existing
  atomic seat triggers count reserved places. NULL booking_state preserves legacy
  bookings. Never interpret that projection alone as payment confirmation.
- Private management pages show reserved/approved status, whole-party amount,
  reference and a bunq link before cutoff. A browser return does not confirm payment.
  Cancellation remains before Saturday 16:00; a trigger cancels the payment
  booking and marks known received money for refund review. No automatic transfer.
- Approval from Saturday 16:30 verifies amount/reference/versions atomically,
  changes reserved to confirmed, synchronizes legacy paid amounts and queues one
  confirmation intent. Cash controls and party/role edits cannot bypass review;
  cancelled pilot bookings cannot be silently restored. Details/identity deletion
  preserve the existing retention rules.
- CSV review lives inside the participant panel. The same participant rows show
  amount/reference/payment state and become green for exact CSV matches. There is
  no second matched-name list. Verified receipts drive pilot course budgets.
  Changing dinners clears the preview. No raw CSV is posted to the server.
- A single Saturday 10:00 reminder_payment intent is queued for pending pilot
  reservations, idempotently; legacy Sunday reminders are suppressed for them.
  Reservation/reminder/confirmation intents are not delivered: both production
  and local transport claimers explicitly exclude all marked pilot registrations.
  The private page explains this local-only limitation. No live mail was sent.
- Automatic legacy meal freezing, waiting-list promotion and closing-summary email
  are disabled for pilot events until a separately reviewed finalization workflow
  exists. Legacy bookings themselves remain intact.

Browser validation: exact January 4 quick signup produced a three-person EUR 21
reservation with one reference/private link; cancellation released the whole group.
The disposable signup/outbox and QA organizer/session were removed. The existing
three synthetic fixtures remain pending (EUR 35) with their original CSV. Desktop
and 390px mobile admin checks verified one participant list, three highlighted
matches, disabled pre-deadline approval and preview reset on a dinner change.

Foundation validation (commit 348635c): 14 payment tests pass, including concurrent approval, collision retry,
stale-party rollback, exact/duplicate CSV matching, DST review boundaries and
seven-day cascade deletion. Type checks and Cloudflare adapter build pass.
Existing regression tests pass across the full run and serial reruns of four
files interrupted by Windows local-port collisions. Browser review covered
local organizer login, €21 group preview, an unknown €0.01 row, explicit approval,
persisted dinner selection, €6/€9/€6 budgets and NL/EN labels. All synthetic
organizer/session/booking/ledger/file fixtures were removed afterward.

## Remaining increments

1. Implement bank-checked unpaid cancellation, refund review/completion and
   head-chef conversion without a second seat. No automatic transfer/refund.
2. Add explicit organizer finalization after bank review, final meal allocation
   and the closing summary. Preserve legacy records and distinguish reserved
   places from confirmed diners in every future communication.
3. Prepare and review pilot email rendering before enabling any transport.
   No photo consent is introduced (it was explicitly reverted earlier).
4. Add private duplicate-link recovery and optional name/email-only device memory
   with forget controls. No dietary/payment/token storage in browser preferences.
5. Test the complete pilot locally before any staging/production decision.

## Decisions before launch

- Agree acceptance of buffer/late payments; CSV has no exact receipt time.
- Confirm the bunq destination is owned by the organizers and test group payments
  manually. Reference preservation for one test is not a provider guarantee.
- Choose the pilot dinner, public capacity accounting for three head chefs,
  Saturday reviewer and exception/final-budget procedure.
- Confirm chef accompanying-guest/refund handling before enabling group edits.
- Retained late-cancellation money requires an explicit budget decision.

Local UI increment: spaced upload area, matched booking rows, separate exception
cards, verified totals and an explicit approval footer. Disable approval until
the review opening instant and show its Amsterdam date; the server returns a
specific not_open response as well as atomically checking both clocks. Event
changes clear the file preview. Keep the three user-requested January 4 test
registrations and their CSV; do not approve or remove them during layout QA.

Integrated-panel validation: 14 payment tests pass, including specific not_open
responses on both clocks. Browser review confirmed the January 4 CSV shows
three matches totaling EUR 35, readable desktop/mobile rows, a disabled approval
button before the stated review time, and cleared previews on dinner changes.
The requested three pending test bookings and CSV were preserved; only the
disposable QA organizer/session was removed.
Final UI type checks pass without warnings. The Cloudflare build passes in an isolated local copy; the active localhost files were locked. Temporary build copies and QA credentials were removed.

Current reservation validation: all 203 tests pass across 30 files, including 20 payment tests. Type checking is clean and the Cloudflare adapter build passes in an isolated copy. Browser review additionally verified English quick signup, the optional helper checkbox and the full-overview link retaining January 4. The prototype is local and uncommitted after checkpoint 348635c; no push, deploy, real mail or bank transaction.

Local review layout refinement: remove the approved-receipts total and duplicate course budgets from the review panel; the event overview remains the source for budgets. Participant cards use higher-contrast neutral labels, ordered display numbers and an expandable original bank reference. Display numbers are navigation aids, not payment identifiers; exact bank matching continues to use the immutable opaque reference. Add heading clearance around the add-person control and stronger notice contrast.

Statement guidance uses the selected event’s registrationWindow opening and cutoff, formatted as full Europe/Amsterdam dates in the active language. Export the complete inclusive date range; when an initial event has no finite opening date, show only the cutoff. This changes guidance, not CSV matching or approval deadlines.

## Readable bank-reference amendment

The user clarified that readability must apply to the actual bank reference,
not an admin-only row label. New references use TGV-7K4M-AB: four random
characters from 23456789ABCDEFGHJKLMNPQRSTUVWXYZ, a separator and an ordered
two-letter suffix AA, AB ... AZ, BA ... ZZ. The suffix cycles with a newly
randomized prefix; a unique index and bounded retries reject active collisions.
The reference is used unchanged in bunq descriptions, private pages and exact
CSV matching. Never guess a mistyped reference or accept a mismatched amount.
Existing 16-character references and the interim numeric format remain valid.

Migration 0030 adds a single non-identifying allocation counter; 0031 installs
the grouped-format allocator. The counter and ledger insert run in the same
transaction; failed writes roll back both, retries preserve existing references,
and identity deletion does not reset the counter. This is a payment identifier,
not a management credential; private-link protection is unchanged.

Only the five named synthetic January 4 fixtures were refreshed locally. The
normal CSV still has three exact matches totaling EUR 35. The exception CSV
retains one altered reference and one EUR 8 payment against EUR 7 expected;
both remain manual-review exceptions. No real records, payments or emails.
Validation: 24 payment tests pass, covering concurrent allocation, suffix
progression/rollover, counter rollback, deletion, old/new format matching,
approval, deadlines and group reservations.

## Manual exception review and undo (local only)

User changed the 16:30 requirement: it is now a recommendation displayed in the
panel, not an approval gate. Admin authentication, bank-check assertion, active
event, both event-end clocks and optimistic versions remain mandatory.

Manual review displays likely references with matching/differing characters;
no fuzzy result is automatically assigned. A human selects the booking and
checks payer, reference and received amount in bunq. A validated bank-reference
alias and actual integer cents are stored; raw CSV, payer names/IBANs and full
bank descriptions stay on the device. Unique aliases and write-time guards
prevent claiming the same reference for different bookings or dinners.

Underpayments remain review/reserved and do not queue confirmation. At least
the expected amount confirms the reservation; excess remains visible and is
excluded from course budgets. This does not initiate a refund or forgive a
shortfall. An existing receipt must be undone before replacement; this slice
does not aggregate multiple transfers. Recognized manual aliases and actual
approved amounts are idempotent on reimport.

Migration 0032 adds nullable unique bank_reference and payment_reviews restore
snapshots. Undo restores prior ledger/paid values and reserved state, increments
versions, records the reversal and removes an unsent queued confirmation. It
refuses stale, cancelled/refunded, closed-event or already-sent/sending-message
cases. Reviews cascade with registration deletion at the existing seven-day
identity deadline; generic audits contain admin/event/action only.

The review checkbox is keyed to the CSV row and selected booking, so an
attestation cannot transfer to another exception when rows disappear or a
selection changes. File previews stay available while unresolved exceptions
remain. Single-file CSV drag/drop and the file picker use the same validated
reader (2 MB maximum); newer file selections supersede older pending reads.
The range displays as 8 Dec – 2 Jan. Export help follows
https://help.bunq.com/articles/how-do-i-export-a-bank-statement and specifies
CSV with Date, Amount and Description columns. No tracking script or bank API.

Validation: 32 focused payment tests pass, including early approval, reference
suggestions, aliases/reimports, over/underpayment bookkeeping, concurrent claims,
undo, sent-message protection and cascading deletion. Browser tests manually
linked Robin and approved Jamie's EUR 8 receipt, verified EUR 1 stayed outside
the course budgets, then undid both. All five synthetic bookings are pending
again. Export guidance/help was checked at desktop and 390px mobile widths.
No external email, transfer, refund, push or deployment.

Local team-capacity clarification: within 30 total places, reserve 3 Main Chef and 3 Helper Chef lead places; 24 places remain for guests. Accompanying people always consume guest places. Public atomic admission holds both role pools, permits helpers after guest places fill, and continues to cap each team role at 3. Main Chef signup stays private/admin-mediated. Unfilled team places are not actual attendees. Full and quick forms expose the remaining eligible role, and the admin shows the allocation. This supersedes holding only Main Chef places in the earlier pilot increment; legacy production behavior is unchanged.

Final focused validation: 36 payment tests pass, including the 24+3+3 allocation and helper group cases. The full regression pass had one existing mixed-arrival test assuming volunteer roles always win; its setup now fills volunteer slots concurrently while room remains, then races guest requests, retaining all capacity/role assertions. All 30 registration tests and payment tests passed on rerun. Temporary QA organizer/session was removed, all five fixture payments were restored to pending, and no mail remains queued for them.

Export tooltip clarification: show separate Web (Bank account → Settings → Export Statement) and App (Profile → Accounting → Export Statement) instructions, followed by the shared date-range and CSV steps, in both languages.

The admin statement date range links to BUNQ_STATEMENT_EXPORT_URL when configured. Keep the account-specific URL in ignored runtime variables, not source control. The authenticated loader accepts only HTTPS web.bunq.com user/account export-statements paths; the link opens a new tab with no referrer and does not pre-fill provider dates. Local configuration is set; no bank page was opened.

Local payment review update: require the exact registration-opening through Saturday-cutoff calendar range, even before the cutoff (4 January: 8 December–2 January). Show Expected/Found and block bulk/manual approvals for known wrong, wider, malformed or inconsistent dates; no override. A changed provider filename may pass only with readable, consistent CSV date evidence. Filename checks cannot prove completeness or bank authenticity. Rejected files animate the picker with reduced-motion support. Synthetic correct/wrong period samples are kept outside source control.

Quick dinner signup uses the date as heading, venue/time/price beneath and a compact mobile toolbar. Optional explicit device-only name/email memory expires after 90 days and can be forgotten; no dietary details, comments, payment references or management links are stored. Walk-in counter opens a bunq request with Amsterdam dinner-date reference TGV-WI-YYYYMMDD and adjustable party size. Shared walk-in transfers are excluded from website-booking matching and manual aliases; organizers record them separately.

Manual payer suggestions exclude eligible bookings already referenced by other positive CSV rows (including known aliases and amount exceptions). The Show all bookings fallback restores eligible pending/review choices; changing this mode clears the selection and its bank-check assertion. A sole remaining booking is informational, never proof of payer identity or an automatic assignment.
