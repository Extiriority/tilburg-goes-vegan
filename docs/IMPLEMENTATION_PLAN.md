# Implementation plan

Payment pilot milestones and first tested increment are tracked in PAYMENTS.md. Keep feature/payment-solution local. Do not enable public payments, live email or deployment during these increments.

Release management: dev → staging → main, with main reserved for production.
CI verifies before environment-scoped deployment and tags successful deployments
using Amsterdam date plus workflow run number. Production deployment remains
gated pending the existing launch requirements; see DEPLOYMENT.md.

The local operations runner now maintains six upcoming fortnightly occurrences, with only the first four visible on the public homepage. Use `npm run operations:watch:local` for ongoing local replenishment or `npm run operations:run:local -- --schedule-only` for a one-off refill without reminders or cleanup. Production scheduling is still a separate launch step.

Recipe editor increment: growing ingredient/preparation/note fields, clickable numbered note references, automatic title slugs, optional grams/kcal and YouTube tutorial, existing optional photo workflow, and public Cook Mode. See RECIPES.md. Local-only; no deployment.

Local scheduled reminder queuing is implemented: Saturday 10:00 undecided and Sunday 18:00 confirmed, with timezone conversion, conditional writes, catch-up limits and per-registration deduplication. The operations runner queues these after cleanup/cutoff cancellation/waiting-list promotion. SMTP transport, rendering, retries and production scheduler remain subsequent slices. See EMAIL_REMINDERS.md.

Local admin increment now covers the shared login, registration/waiting lists with safe edits, gathering editing/cancellation, gathering-day manual promotions and recipe/photo publication. Production auth validation, email/password-reset delivery, R2 provisioning approval and launch operations remain separate gates. See ADMIN.md.

Local meal allocation and automatic waiting-list promotion through Sunday are implemented, with atomic notification intents and a combined privacy/waiting-list watcher. Authenticated contacted-person promotion is implemented locally; email delivery and production scheduling remain subsequent gates. See WAITING_LIST.md.

The two-gathering registration window is enforced server-side with Amsterdam midnight opening dates and visible bilingual date notices. No cron or database migration is needed for opening; the next request evaluates the current time.

Local privacy cleanup is implemented and tested, with once-only and minute-watch commands. Production Cron integration, backup restore gating and mailbox/Excel procedures remain launch gates. See PRIVACY_CLEANUP.md.

Phase 3 local slice is implemented: signup, undecided confirmation, cancellation, dietary/comment updates, hash-only private management credentials and atomic outbox intents. Production remains disabled pending SMTP, promotions, abuse protections, privacy review and retention operations. See REGISTRATION.md.

See [ARCHITECTURE_REVIEW.md](ARCHITECTURE_REVIEW.md) for the 14 October review, additional unresolved decisions and the concrete incremental gates. The initial scaffold covers the foundation and schema portion only; it does not complete later business workflows or production validation spikes.

Phase 0: verify Cloudflare free-tier limits, D1 transaction semantics, SMTP transport, scheduled execution and backup/export feasibility. Phase 1: scaffold SvelteKit, Tailwind, Drizzle, CI and localization. Phase 2: schema and event generation. Phase 3: registration state machine and management links. Phase 4: emails, cron and waitlist. Phase 5: admin, recipes and R2 media. Phase 6: privacy cleanup, analytics, accessibility and launch checks.
Open decisions: additional organizer recipients; approved WhatsApp invite URL; official privacy-controller contact details; SMTP configuration; detailed cancellation-event edge cases; domain and deployment credentials.
Do not fabricate these values. Use placeholders in development, document decisions in CHANGELOG and request organizer confirmation before production launch.

## Definition of done

Automated tests must cover 14-day recurrence across DST; next-four generation and cancellation exceptions; role slots and total capacity under concurrent signups; 80% public status boundary; Saturday cutoff; undecided state; waitlist ordering and Saturday meal allocation; Sunday-to-Monday promotion switch; organizer manual Monday cutoff; venue-change notifications; duplicate-email prevention; language choice; dietary consent; retention deletion; token expiration; email retries and idempotency.
Use unit tests for pure business rules, integration tests against local D1 for schema and transactions, and browser end-to-end tests for registration, admin and mobile accessibility. Include failure injection for SMTP and cron reruns.
Acceptance requires passing tests, verified backup restore, secrets configured, bilingual privacy notice reviewed and organizer approval of final content.

Completed local admin increment: combined gathering/participant view, status ordering/colors and compact editors, one-off gatherings, name-only walk-ins with explicit atomic capacity/meal overrides, and distinct No-show attendance. Additive migration 0006 preserves existing signup checks/data. Validation covers concurrent guests, rollback, stale edits, waiting-list priority, one-off date handling and seven-day deletion. Production gates and the no-deploy instruction remain in effect.

15 October increment: confirmed-person heading, instant status dropdowns with constrained reversals, local on-site payment checkbox/amount, and all-or-nothing group registrations. Verify concurrent grouped capacity, fixed meal ceilings, unchanged volunteer slot limits, stale writes, restoration rejection, payment correction after 19:00 and seven-day deletion before local migration. No deployment.

Local actual-cost increment: remove per-status count chips, add chef actual-cost/reimbursement controls and an actual-money balance. Migration 0010 is applied locally. Verified stale writes, cost correction without rewriting reimbursement, missing/zero costs, cancelled-record inclusion and seven-day deletion; 81 tests pass. No deployment.

Implemented local organizer gathering dietary editor, separate atomic versioned storage, combined website/external summaries and +24h deletion. Migration 0011 applied locally; 89 tests pass. No deployment.

Quick-add organizer increment complete: compact name/group/source fields, automatic atomic whole-party accommodation after cutoff, source display and additive local migration 0012. 90 tests pass; no deployment.

Local organizer role increment complete: shared volunteer slots, organizer chef expense bookkeeping and compact name/group/role/source layout. Local migration 0013 applied; 92 tests pass and type checks are clean. No deployment.

Implemented status/deadline refinements with exact gathering-day midnight and cutoff tests, notification atomicity/idempotency, grouped lists and revised payment displays. Local operations sweep and authenticated admin/private-page catch-up handle undecided expiry. 96 tests pass. Production scheduling and email delivery remain pending; no deployment.

SEO increment implemented locally: language URLs, structured data, sitemap/robots, social metadata and editable descriptions. Launch validation requires the confirmed domain, production headers, Google rich-result/social-preview checks and Search Console ownership. See SEO.md.

9 December 2026: staging review adds organizer-managed plain-text blog posts (title slug, excerpt, paragraph body, optional author/SEO description, drafts/publication, versioned editing/deletion). No seeded posts or automatic translation. Public /nl/blog and /en/blog list published posts; homepage shows latest three and an empty introduction until posts exist. Blog details use localized links and BlogPosting metadata. Homepage recipe carousel reads actual published recipes. Bilingual /faq explains community dining, no takeaway, optional guest cooking and current registration rules. Keep this release in staging until explicit production approval. Additive blog_posts table contains public editorial content only; no participant data or messages.

9 December blog photo increment: one optional cropped WebP cover per post, with replacement, deletion and alt text. Reuse local 4:3 crop/zoom and optimized full/thumbnail variants; store blog_media references separately under blogs/ R2 keys. Protect draft image previews with organizer authentication and expose public images only while the post is published, without browser caching. Version-check photo writes; preserve cleanup metadata for retry on R2 deletion failures. Whole blog cards link to the post, with the image on the right, and article photos sit below the title/intro. Shared public header includes Blog/FAQ in both languages and on mobile. Staging only.

Local reservation increment (feature/payment-solution): the January 4 local pilot is connected to full and exact-date quick signup. One atomic transaction stores the party, hash-only management credential, opaque payment reference and reservation intent. Pending and confirmed pilot bookings occupy seats; only organizer bank review confirms payment. Pilot messages remain queued locally and are excluded from both delivery claimers; no production/staging activation. No participant bank identity or raw CSV is stored. Existing +24h dietary and +7-day identity/payment deletion remain. Refund completion, bank-checked unpaid cancellation, final meal allocation/closing summary, mail delivery and chef conversion still need separate implementation/review before launch. See PAYMENTS.md.

Readable payment references (local-only amendment): actual bank descriptions now use TGV-7K4M-AB, with four random unambiguous characters and an ordered letter pair. Migrations 0030/0031 use one non-identifying counter and transactional allocation; legacy references remain accepted. Admin row numbers were replaced by the actual reference. No new participant data or retention changes; no push/deployment. See PAYMENTS.md.

Local manual-payment-review amendment: the organizer can explicitly link a mistyped bank reference and record the actual amount after checking bunq. Partial receipts remain unconfirmed; approved excess is excluded from course budgets. Migration 0032 adds unique bank-reference aliases and cascading payment-review restore snapshots, retained only with the registration (+7 days). Undo is versioned, restores previous paid/booking state and removes unsent confirmation intents; sent-message/refund/cancellation guards remain. Saturday 16:30 is now a warning/recommendation, as explicitly requested, not a blocking deadline. CSV drag/drop and compact date/export help remain client-side. See PAYMENTS.md; local only.

Local team-capacity clarification: within 30 total places, reserve 3 Main Chef and 3 Helper Chef lead places; 24 places remain for guests. Accompanying people always consume guest places. Public atomic admission holds both role pools, permits helpers after guest places fill, and continues to cap each team role at 3. Main Chef signup stays private/admin-mediated. Unfilled team places are not actual attendees. Full and quick forms expose the remaining eligible role, and the admin shows the allocation. This supersedes holding only Main Chef places in the earlier pilot increment; legacy production behavior is unchanged.
