# Database design

Local payment foundation: migration 0028 adds registration_payments with a unique reference, expected/received/refunded integer cents, payment state and optimistic version. FK deletion cascades with registrations. No raw statements, IBANs or payer identities are stored. No backfill of legacy rows. Migration 0029 adds events.payment_pilot (default 0), nullable booking_state, cancellation timestamp/reason, and guards against changing a payment party or bypassing bank verification with cash controls. New pilot rows use reserved/confirmed/cancelled booking_state; NULL preserves legacy semantics. registrations.status=confirmed is the existing capacity projection for reserved and confirmed seats, not proof of payment. Application displays and communications must inspect booking_state. Cancellation synchronizes the ledger atomically; deletion still cascades. See PAYMENTS.md.

Migration 0027 adds nullable blog_posts.blocks JSON and changes blog_media to a (post_id,slot) primary key. Existing links migrate to slot=cover; inline slots match validated photo-block UUIDs. Media ownership remains post-scoped, unique per asset and cascade-deleted with the post. Removing a block drops its link atomically with the versioned content save; R2 cleanup follows. No participant fields are added.

Registration-closing emails reuse email_outbox with an event_id and NULL registration_id. The registration_summary template has one unique event/recipient key and purge_at at scheduled end +24 hours. Counts, confirmed names and dietary data are rendered from current records and are not stored in the queue. No migration or additional participant fields.

Migration 0023 adds pantry_items with bilingual names, category, unit, nullable
integer quantity_milli, optimistic version and UTC update timestamp. Amounts use
thousandths of the chosen unit; NULL means uncounted, zero means empty. A unique
case-insensitive English-name index prevents duplicates. Migration seeds common
ingredients without claiming stock. These non-personal shared counts persist
across gatherings and are separate from recipe ingredients/participant retention.

Migration 0022 adds expiring request_limits with a keyed hash per action/IP/time
window and an atomic attempt counter. No raw IP or participant ID is stored.

Migration 0019 adds announcements with a title, plain-text message, UTC update/publication timestamps and optimistic version. A null publication timestamp hides the entry; the public query returns only the five newest published posts.

Migration 0018 adds recipes.allergens, a JSON array of canonical allergen IDs (default []). Server validation rejects unknown IDs and canonicalizes duplicates before version-checked publication.

Migration 0016 adds recipes.notes (validated numbered-note/target JSON, default []), youtube_video_id (validated video ID), nullable serving_grams and calories_kcal. Existing ordered recipe ingredient/step tables remain unchanged. The server validates reference indices and list limits before atomic publication.

Admin migration `0005_nifty_silver_surfer.sql` adds `admin_login_limits`, non-identifying `admin_write_receipts`, and optimistic recipe versions. Existing event/registration versions and foreign-key/capacity constraints remain in use. `schema.ts` is formatted and grouped by domain; formatting alone produced no schema changes. See ADMIN.md.

Meal allocation is confirmed as the Saturday-cutoff confirmed count. The existing `events.meal_allocation` field stores the one-time snapshot; cancellation/edit services freeze it before post-cutoff writes, and existing capacity triggers enforce the ceiling. No new migration is needed. See WAITING_LIST.md.

Retention interpretation is now confirmed: elapsed UTC +24 hours and +7×24 hours from scheduled dinner end. Cleanup uses existing tables and foreign-key cascades; no new migration is needed. Participant rows are deleted, with only non-identifying cleanup counts retained. See PRIVACY_CLEANUP.md.

Registration increment adds `registration_mutations` in `0004_living_micromax.sql`. Unique registration/version receipts and an applied-row CHECK ensure failed conditional edits roll back the entire D1 batch, including emails. Existing registrations, token rows and outbox schemas remain compatible. See REGISTRATION.md.

Executable foundation: `src/lib/server/db/schema.ts`, generated `drizzle/0000_wooden_fenris.sql`, and custom `drizzle/0001_capacity_guards.sql`. UTC epoch milliseconds are used consistently. Identity columns permit NULL only after anonymization; active email uniqueness is a partial index. Capacity triggers cover inserts, promotions, role changes and event capacity reductions, with a nullable meal ceiling until the confirmed-count snapshot is frozen at cutoff. Services must still enforce deadlines, authorized state transitions and optimistic versions, and batch changes with outbox intents. Token expiry is dinner end; retention uses elapsed time from scheduled dinner end. Referenced venue rows must be treated as immutable snapshots.

Recommended D1 tables: settings, venues, events, registrations, registration_tokens, admin_users, admin_sessions, password_reset_tokens, recipes, recipe_ingredients, recipe_steps, dishes, media_assets, dish_media, recipe_media, email_outbox, email_attempts, audit_events, scheduled_job_runs and privacy_cleanup_runs.
Core relations: event has many registrations; venue may be default or overridden by event; recipe and dish have ordered media links; outbox messages reference event/registration where appropriate; audit events reference administrative actions without duplicating sensitive dietary details.
Prefer integer timestamps (UTC milliseconds) or ISO UTC strings consistently. Store Europe/Amsterdam as event timezone. Normalize email for uniqueness; use surrogate IDs (ULID/UUID) and explicit foreign keys. Sensitive text is excluded from audit logs.

## Constraints and concurrency

Key constraints: unique event occurrence date (or recurrence key); unique active event/email registration via a normalized-email strategy that supports cancelled historical records; role slot and capacity limits enforced in a write transaction or equivalent serialized D1 write path; unique outbox idempotency key; unique cron operation per event/trigger.
D1 SQLite has specific transaction and binding limitations; validate atomic multi-statement behavior using the deployed Workers/D1 APIs. Do not assume an ordinary application-side count followed by insert is concurrency safe.
Create indexes for registrations(event_id,status,created_at), registrations(event_id,email_normalized), events(starts_at,status), email_outbox(status,next_attempt_at) and scheduled jobs due time. Treat sensitive-data retention as a schema-level design concern.

## Suggested Drizzle entities

| Table | Key fields |
|---|---|
| events | id, occurrence_key, starts_at, timezone, venue_id, capacity, meal_allocation, status |
| registrations | id, event_id, email_normalized, full_name, role, status, language, dietary_notes, comments, created_at |
| registration_tokens | id, registration_id, token_hash, revoked_at |
| email_outbox | id, idempotency_key, recipient, template, locale, status, next_attempt_at |
| recipes | id, slug, title, category, chef_credit, created_at |
| dishes | id, title, description, recipe_id, published_at |
| media_assets | id, r2_key, mime_type, width, height, alt_text |
| admin_users | id, email, password_hash |
| admin_sessions | id, admin_id, session_hash, expires_at |
| privacy_cleanup_runs | id, event_id, cutoff, result |

Schema is conceptual, not executable SQL. Codex must derive migrations and test all constraints.

## Organizer guests and attendance

Migration 0006 adds walk_in_guests (name, comments, event, confirmed/cancelled/no_show status, optimistic version, timestamps and explicit override flag/reason) and registration_no_shows (registration primary key with cascading deletion, timestamp). Public registrations retain required email/name checks. A normal registration marked absent transitions its booking to cancelled and receives a no-show marker in the same transaction.

The confirmed_participants SQL view unions confirmed normal registrations and walk-ins. All capacity, role, meal snapshot and promotion counts use this view; database insert/update triggers cover both participant tables and event limit reductions. An organizer override raises only the selected event limits in the same transaction as the walk-in insert; a failed insert rolls back the increase. The custom view/triggers are hand-written SQL in migration 0006; preserve them in later migrations. No-show markers cascade when registrations are deleted. Walk-ins and override reasons are deleted at dinner end +7 elapsed days, even for cancelled gatherings.

Migrations 0007/0008: nullable paid_at, nonnegative integer paid_amount_cents and extra_guests (0–99, default zero) on registrations/walk_in_guests. confirmed_participants now exposes seats=1+extra_guests. Capacity/meal triggers sum seats while volunteer checks count role-bearing records; update triggers include extra_guests. Group/payment validity triggers preserve integer/range checks. No-show markers remain separate, cascading with registrations. Payment/group details are deleted with identity rows and excluded after retention expires.

Migration 0009 adds previous_status to both participant tables for safe cancellation reversal. It is retained only with the participant row and is deleted at the same identity deadline; it contains an enum-like state, never names or payment details.

Migration 0010 adds chef_cost_cents and chef_reimbursed_cents (nonnegative integers, default zero), plus nullable chef_cost_recorded_at on registrations. Trigger guards enforce integer cents. A separate recorded timestamp distinguishes unknown costs from actual zero cost. Expense corrections preserve reimbursed cents. All three fields cascade away through participant deletion at the identity deadline; audits carry no amounts or participant text.

Structured dietary input uses a TGV_DIETARY_V1-prefixed JSON value within dietary_notes (canonical allergen IDs, Other, preparation and optional legacy text). Existing plain text remains readable. No new column, migration or retention path is introduced.

Migration 0011_short_whiplash adds gathering_dietary: one event-keyed notes value, optimistic version and UTC updated_at. Notes use the same structured dietary encoding; no participant identifiers. Cascade on event deletion, hide and delete at scheduled end +24h.

Migration 0012_damp_frog_thor adds walk_in_guests.source (WhatsApp/unannounced for new quick adds; legacy rows retain other). Existing override columns remain compatible: quick-add accommodation stores a system-generated source reason, never asks for participant/private text. Source is deleted with the walk-in at +7 days.

Migration 0013_naive_vapor adds role (legacy default guest), chef_cost_cents, chef_reimbursed_cents and chef_cost_recorded_at to walk_in_guests. Rebuilt confirmed_participants exposes stored organizer roles. Added role/expense validity and combined volunteer-slot trigger guards. Preserve these custom SQL definitions in later migrations.

Migration 0020 adds announcements.sort_order (non-null integer, default 0), preserving the publication order of existing announcements.

Migration 0021 adds seo_metadata (page+locale primary key and editable description) and nullable recipes.meta_description. Existing recipes fall back to their description.

Pantry stock import (2 December 2026): 74 supplied items, four inventory sections, tbsp/cubes/bulbs alongside existing units, and optional packaging notes (up to 100 characters), included in the WhatsApp copy. Migration preserves edited or counted entries and custom items.

9 December 2026: staging review adds organizer-managed plain-text blog posts (title slug, excerpt, paragraph body, optional author/SEO description, drafts/publication, versioned editing/deletion). No seeded posts or automatic translation. Public /nl/blog and /en/blog list published posts; homepage shows latest three and an empty introduction until posts exist. Blog details use localized links and BlogPosting metadata. Homepage recipe carousel reads actual published recipes. Bilingual /faq explains community dining, no takeaway, optional guest cooking and current registration rules. Keep this release in staging until explicit production approval. Additive blog_posts table contains public editorial content only; no participant data or messages.

9 December blog photo increment: one optional cropped WebP cover per post, with replacement, deletion and alt text. Reuse local 4:3 crop/zoom and optimized full/thumbnail variants; store blog_media references separately under blogs/ R2 keys. Protect draft image previews with organizer authentication and expose public images only while the post is published, without browser caching. Version-check photo writes; preserve cleanup metadata for retry on R2 deletion failures. Whole blog cards link to the post, with the image on the right, and article photos sit below the title/intro. Shared public header includes Blog/FAQ in both languages and on mobile. Staging only.

Readable payment references (local-only amendment): actual bank descriptions now use TGV-7K4M-AB, with four random unambiguous characters and an ordered letter pair. Migrations 0030/0031 use one non-identifying counter and transactional allocation; legacy references remain accepted. Admin row numbers were replaced by the actual reference. No new participant data or retention changes; no push/deployment. See PAYMENTS.md.

Local manual-payment-review amendment: the organizer can explicitly link a mistyped bank reference and record the actual amount after checking bunq. Partial receipts remain unconfirmed; approved excess is excluded from course budgets. Migration 0032 adds unique bank-reference aliases and cascading payment-review restore snapshots, retained only with the registration (+7 days). Undo is versioned, restores previous paid/booking state and removes unsent confirmation intents; sent-message/refund/cancellation guards remain. Saturday 16:30 is now a warning/recommendation, as explicitly requested, not a blocking deadline. CSV drag/drop and compact date/export help remain client-side. See PAYMENTS.md; local only.

Local team-capacity clarification: within 30 total places, reserve 3 Main Chef and 3 Helper Chef lead places; 24 places remain for guests. Accompanying people always consume guest places. Public atomic admission holds both role pools, permits helpers after guest places fill, and continues to cap each team role at 3. Main Chef signup stays private/admin-mediated. Unfilled team places are not actual attendees. Full and quick forms expose the remaining eligible role, and the admin shows the allocation. This supersedes holding only Main Chef places in the earlier pilot increment; legacy production behavior is unchanged.
