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

The initializer is a service foundation exercised with synthetic fixtures only.
It is **not wired into public signup**. Existing registrations, capacity handling,
emails, cancellation and reminders retain their existing behavior. The ledger
does not yet make an existing confirmation a payment reservation.

Validation: 14 payment tests pass, including concurrent approval, collision retry,
stale-party rollback, exact/duplicate CSV matching, DST review boundaries and
seven-day cascade deletion. Type checks and Cloudflare adapter build pass.
Existing regression tests pass across the full run and serial reruns of four
files interrupted by Windows local-port collisions. Browser review covered
local organizer login, €21 group preview, an unknown €0.01 row, explicit approval,
persisted dinner selection, €6/€9/€6 budgets and NL/EN labels. All synthetic
organizer/session/booking/ledger/file fixtures were removed afterward.

## Next increments

1. Connect the existing form's full and exact-event quick views to an atomic
   reservation + ledger + management credential + reservation email transaction.
   Model reserved separately from confirmed in every participant query, capacity
   guard, dietary summary and admin view. Preserve existing legacy records.
2. Add private payment/retry UI, Saturday-only payment reminder and deadline
   controls; suppress legacy Sunday mail for pilot bookings. No account or photo
   consent is introduced (photo consent was explicitly reverted earlier).
3. Organizer approval confirms reservations and queues confirmation atomically.
   Implement bank-checked unpaid cancellation, refund review/completion and
   head-chef conversion without a second seat. No automatic transfer/refund.
4. Add private duplicate-link recovery and optional name/email-only device memory
   with forget controls. No dietary/payment/token storage in browser preferences.
5. Test the complete pilot locally with synthetic fixtures before any staging or
   production decision. Do not send live emails or follow real payment links.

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
