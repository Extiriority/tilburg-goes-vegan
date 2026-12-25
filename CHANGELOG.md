# Changelog

## Unreleased — local payment reservations
- Link the admin export date range to a privately configured bunq export page in a new tab.
- Distinguish bunq Web (bank account → Settings → Export Statement) and mobile-app export steps in the help tooltip.
- Reserve both three Main Chef and three Helper Chef places within the pilot capacity (24 guest places for a 30-seat dinner), including role-aware signup and guest-counted accompanying people.
- Add explicit manual reference linking with character comparisons, actual-amount review, excess-aware budgets and versioned undo; keep partial payments reserved and reject duplicate credit claims.
- Make Saturday 16:30 a recommended review time with an early-approval warning.
- Compact the export range, accept CSV drag-and-drop and add bilingual bunq export help.
- Use readable actual bank references such as TGV-7K4M-AB: four random characters without 0/O or 1/I, plus an ordered two-letter suffix. Allocate atomically, retain older references, and show the actual reference prominently instead of row numbers.
- Show the selected dinner’s actual registration-opening and Saturday cutoff dates as the bank-statement export range.
- Simplify payment review by removing duplicate totals/course budgets, spacing the participant heading from controls, strengthening notice contrast and adding numbered booking labels with expandable bank references.
- Integrate payment review into Gatherings & participants, with responsive spacing, clearer CSV/match cards and deadline-aware approval controls.
- Add isolated payment ledger, opaque references and amount-only bunq URL construction.
- Add local-only authenticated CSV review with exact matching, exceptions, atomic approval, verified course budgets and seven-day cascading deletion.
- Connect local pilot signup and exact-date /nl/r/YYYY-MM-DD and /en/r/YYYY-MM-DD links to atomic whole-party reservations, unique payment references and private bunq retry links.
- Merge payment review into the participant panel; show payment details once and highlight CSV matches in the participant rows. Verified receipts drive pilot budgets.
- Reserve three Main Chef seats, enforce helper limits and both deadline clocks, confirm only through versioned bank approval, and protect paid parties from cash/role/size bypasses.
- Queue reservation, Saturday payment-reminder and post-review confirmation intents without delivering pilot mail. Preserve legacy bookings and the three requested January 4 fixtures. No push, deployment, real payment or email.

## 2026-12-22
- Add a polite €7 contribution request for confirmed paying guests who cannot attend after the cancellation deadline, in the notice, FAQ and future participant emails.
- Close participant cancellation at Saturday 16:00 with atomic deadline checks, a yellow private-page explanation and bilingual homepage/FAQ/email guidance; preserve organizer handling and dietary edits.

## 2026-12-18
- Shorten signup chef/dietary guidance and keep the public allergen checklist in two columns on mobile.
- Simplify public allergy input to icon-labelled main choices and a directly visible free-text field; point general comments to the dietary section and preserve existing selections.
- Add ordered text/photo blog blocks with captions, alt text and safe independent media replacement/removal, preserving old posts and covers.
- Credit Next Up, R-newt and giang.dev on public pages using supplied logos.
- Add recipe step names and organization author fallback to structured data; retain factual optional fields only.
- Add signed form-age and honeypot signup checks alongside existing rate limits; keep dietary email limited to the registration-closing summary.

## 2026-12-06
- Replace the small analytics notice with a centered, readable choice dialog; keep both choices visible on small screens and preserve consent, privacy access and preference controls.

## 2026-12-05
- Add confirmed names, roles and extra-guest counts to future organizer closing summaries, keeping dietary requirements in a separate combined section; do not resend the existing summary.
- Remove the prelaunch registration note when signup is enabled; use honest unavailable fallback labels and update role/recipe introductions in Dutch and English for public sharing.

## 2026-12-03
- Send organizers one closing summary with group/role totals and combined dietary requirements, using current data, deduplicated delivery and the dietary deletion deadline.
- Email organizers about guest cancellations as well as volunteer cancellations, with contact details and optional notes; support private-link and admin cancellation paths.
- Tailor email arrival guidance to the registered role: dinner and optional social time for guests, cooking arrival for helpers/Main Chefs; clarify payment on arrival in both languages.
- Make the WhatsApp invitation in participant emails explicitly invite questions and comments, in Dutch and English.
- Notify organizers of every new registration with contact details and optional notes; include private community links in participant emails.
- Reserve Main Chef assignment for organizers after coordination through WhatsApp; explain prior attendance and community membership requirements.

- Added adjustable servings to public recipes with a saved portion count. Ingredient amounts scale from original values, including fractions/ranges and package counts; package sizes stay fixed and ambiguous quantities are flagged. Original instruction prose, timings, temperatures, per-serving nutrition and SEO data remain unchanged.

- Show a single labelled management link in HTML participant emails, without the long visible private URL or a duplicate button. Plain-text emails retain the full URL; NL/EN and test emails use the same link style.

- Connected Matomo site 2 at stats.noregt.com for opt-in public page statistics, including client navigation. No remote tracking JavaScript, cookies, visitor IDs, form data, queries, referrers, admin/private pages or staging tracking. Visitors can decline/withdraw, and DNT/GPC are respected.

- Imported the organizers’ 74 pantry items and exact stock into four sections, retaining mixed units and packet-size notes. Existing edited/countable stock is preserved.

- Added an organizer pantry with 65 uncounted starter ingredients, exact quantities/units, red empty-item links, editable entries with stale-write protection, bilingual fuzzy search/highlighting, SVG category icons and a WhatsApp clipboard summary.

- Clarified Main Chef grocery shopping and full reimbursement on the homepage and in bilingual confirmation emails, including organizer contact before shopping to coordinate dishes, budget and existing ingredients.

- Simplified public registration to four visible fields with expandable guests/allergies/comments, consent inside the allergy section, a separate reminder-only option and a shorter privacy footer. Collapsing sections preserves entered values.

- Replaced the venue card's leading diagonal arrow with a matching SVG map icon, retaining the external-link arrow in its directions text.

- Grouped privacy subheadings visually with their following paragraphs using larger section gaps and tighter heading-to-body spacing.

- Restored click-to-load Google Maps, clarified dinner at 19:00 with optional earlier cooking/socializing in both languages, and added gentle scroll-driven desktop/mobile plant motion with reduced-motion support.

- Replaced the old local-test privacy notice with bilingual operational information using the confirmed Tilburg Goes Vegan name/contact, retention, providers, consent and privacy-request details; final organizer review precedes public cutover.

- Added gated production registration/admin, atomic public-write limits, one-time organizer password resets, private scheduled retention/recurrence/wait-list/reminder processing, live EU SMTP notification rendering and failure review, isolated production bootstrap, and a private daily backup workflow. Domain cutover and live validation remain pending.

- Added verified branch deployments (staging → private staging, main → gated production), Amsterdam date-based release tags, isolated resource configuration and demo-domain cutover instructions. Production launch requirements remain pending.

- Replaced the colleague-named SMTP address in outgoing From headers with hallo@mailgun.tilburggoesvegan.nl; replies use the existing organizer mailbox.

- Connected automatic staging confirmations to the verified Mailgun EU domain, with replies directed to the organizer mailbox and the two-address test restriction retained.

- Added a playful bilingual error page with a licensed, locally hosted photograph of carrots by Wayne Pulford.

- Removed gathering detail links from homepage cards while keeping the public pages and production sitemap entries.

- Added language-specific public URLs, editable SEO descriptions, canonical/hreflang and social metadata, robots/sitemap routes, structured Organization/Recipe/Event data and public gathering details. See docs/SEO.md. Migration 0021 applied locally.

- Added editable announcement display order for the homepage carousel and organizer list.

- Included reported gathering allergens and dietary details when copying the course budget for WhatsApp.

- Made the organizer gathering budget chip open a bilingual dummy payment QR preview.

- Fixed staging Access key retrieval using the redirect mode supported by Cloudflare Workers, removing the deployment's expiring key snapshot dependency.

- Added a scheduled staging Worker for sandbox SMTP confirmations to approved testers.

- Fixed browser submissions on organizer pages while preserving cross-site form checks and private-link referrer protection.

- Added a fail-closed staging mode for registration and organizer sign-in that verifies the Cloudflare Access assertion. Production remains disabled.

- Closed participant edits and cancellations at dinner start and updated the confirmation email. Private links remain viewable until dinner ends.

- Added permanent participant deletion from the organizer list, including linked database records and protection against stale edits.

- Added branded bilingual local confirmation emails with plain-text and HTML formats and a verified private management link.

- Fixed the local Mailgun queue command so Wrangler startup messages cannot be mistaken for JSON results.

- Added a sandbox sender for one persistent local registration confirmation per run, with atomic claims, bounded retries and no automatic resend after ambiguous delivery.

- Added a local Mailgun confirmation test driven by a synthetic registration in an isolated D1 outbox.

- Added a local PowerShell command to send one dummy email through the Mailgun sandbox with a hidden password prompt.

- Added confirmed announcement deletion and a homepage carousel with manual navigation, pause and reduced-motion support.

- Extended the rolling fortnightly schedule to six planned dates. The homepage shows only the next four; later dates are marked admin-only. Local operations now replenish the schedule.

- Added organizer-managed announcements with editable title/message, a homepage visibility toggle and a public section for the five newest published posts.

- Added optional recipe allergen selection using shared icons/categories, validated storage and possible-allergen chips on public details. Local migration 0018 keeps existing recipes unmarked.

- Added live recipe-photo cropping with zoom and positioning for new or existing images, local 4:3 WebP generation and an explicit apply-before-save flow.

- Simplified recipe photos to one optional image with replace/delete and description editing. Atomic version checks preserve current photos on stale requests; unreferenced variants are cleaned up with retry metadata on storage failure. Legacy photos remain until explicitly replaced/deleted.

- Widened desktop recipe details to a maximum of 1440px, retaining equal columns and mobile stacking.

- Made desktop recipe text and photo/video columns equal in width.

- Moved recipe tutorials into the desktop photo sidebar while keeping them below the steps on mobile, with one opt-in player instance.

- Fixed YouTube error 153 by letting the opt-in tutorial iframe send an origin-only referrer; global private-link referrer protection stays unchanged.

- Strengthened the alternating preparation-row green for clearer separation.

- Moved ingredient note links inline beside ingredient text.

- Tightened ingredient/preparation spacing and added pale alternating step backgrounds while retaining yellow selected-step highlights and 44px tap targets.

- Added ingredient checkboxes with strikethrough, clickable yellow preparation highlights with numbered stamps, hover feedback and a proper Cook Mode toggle. Cooking progress stays local to the page.

- Restyled recipe details with chef credit beside the title, matching servings/time icons, a rounded photo gallery on the right and nutrition at the bottom; mobile stacks the gallery above instructions.

- Rounded public recipe-card corners, clipping cover images to the same curve.

- Added optional serving counts and total minutes to recipe editing, cards and details; existing serving weights also appear on cards. Local migration 0017 preserves unspecified values as empty.

- Added a chef-hat SVG beside chef credits on recipe cards, with a screen-reader label.

- Color-coded recipe course chips: yellow soup bowl for starters, green serving dish for mains, and pink cupcake for desserts, with matching SVG icons and visible text labels.

- Added a bilingual course chip beside each public recipe-card title.

- Redesigned the public recipe listing as two columns of image-led cards, with larger responsive photos and text underneath; cards stack on small screens.

- Rebuilt recipe authoring with growing quantity/ingredient rows, numbered steps and linked notes, automatic slugs, optional serving grams/kcal and a click-to-load YouTube tutorial. Added public Cook Mode and retained optional photo uploads. Local migration 0016 preserves existing recipes.

- Added local Saturday/Sunday reminder queuing with Amsterdam DST handling, deadline guards, concurrent deduplication and privacy cleanup tests. No messages are sent or deployed.
- Repaired migration history lost with the deleted branch: restored 0014 and Drizzle metadata so fresh databases correctly apply the existing 0015 rollback; the final schema still has no photo-consent field.

- Tightened mobile agenda cards with abbreviated months and single-line availability chips to keep adjacent cards aligned.

- Explicitly welcomed beginners in the English and Dutch helper-chef descriptions.

- Added chatting alongside games in the bilingual guest description.

- Clarified guest arrival times: games from 18:00 and dinner at 19:00, in both languages.

- Added the 19:00 dinner start to the bilingual guest-role description.

- Simplified bilingual role descriptions by removing repeated prices, naming the chef card Main Chef/Hoofdchef and welcoming guests for games and/or dinner.

- Added colored agenda availability chips, defaulted signup to the first open gathering, and linked open agenda cards to the matching form selection.

- Moved join-section contact/map below the form on mobile only, shortened gray gathering notices to their opening weekday/day, and colored availability green, mustard yellow and pink.

- Restored the undecided checkbox at the bottom of the registration form with bilingual wording for a selected-dinner email reminder, without implying a mailing-list subscription.

## 2026-10-15

- Simplified the organizer allergen editor with a shorter heading, removed introductory copy and tighter checkbox spacing while retaining touch targets.

- Kept the gathering label, selector and accessible calendar-plus add button on one line on desktop and mobile.

- Tucked the venue line directly below the gathering date beside the edit button for a more compact heading.

- Shortened gathering-card dates to weekday/day/abbreviated month and muted the smaller venue line, hiding its postal code without changing stored addresses.

- Widened mobile participant cards and kept names, status, amounts and payment controls on one compact row, with roles below names and payment labels above the right-aligned checkboxes.

- Styled the Saving… notification with the existing blue palette; Saved remains green.

- Moved chef-cost Saving… feedback into the same top notification as Saved, keeping it visible while the request is pending.

- Preserved financial-summary expansion through saves, cost updates and page reloads within the same tab, separately for each gathering.

- Excluded confirmed unannounced parties (including extra guests) from course budgets while retaining them in attendance and actual finances.

- Made the gathering financial summary collapsible using a full-width divider and chevron, opening automatically one hour before dinner while retaining manual control.

- Moved organizer save feedback into a top-of-screen notification that fades away after three seconds, and gathering editing into an accessible icon button beside its title.

- Restored the NL/EN switch beside compact admin navigation, with instant updates and persisted preference without reloading forms.

- Added Coconut/Kokos as an extra organizer allergen choice with its own green SVG gathering chip.

- Restored original desktop chip spacing and increased text padding on mobile only.

- Restored previous gathering-chip padding and added spacing around chip text rather than icons.

- Removed duplicate focus outlines from organizer amount fields and reduced their width, retaining one visible green focus border.

- Added a little horizontal padding to all gathering-card chips across desktop and mobile.

- Restored No report text beside the empty-allergen icon at every mobile width.

- Shortened the generic organizer save error to Could not save, try again, with matching Dutch copy.

- Corrected estimated course budgets to max(0, confirmed people minus 3) × €2/€3/€2, matching the organizer’s reference table.

- Enlarged the No allergens reported icon to 24px.

- Added a decorative crossed-out allergen SVG to the empty dietary chip on desktop and mobile, with an accessible label at narrow widths.

- Kept only confirmed entries in Participants and combined all remaining statuses in one separate Other registrations card below.

- Hid the WhatsApp source label beside participant names while retaining the saved source.

- Made Add person and existing participant editors mutually exclusive: opening one closes the other.

- Shortened the Add person field label to Extra guests.

- Wrapped participants in a matching card and moved Add person into an accessible icon toggle beside its title; repeated-entry behavior remains intact.

- Add person now saves without page navigation, stays open, preserves source, and clears/refocuses the name for repeated entries; failed submissions retain inputs.

- Compact SVG-only organizer navigation with accessible names/tooltips; removed the public-site back link and moved logout into Overview.

- Removed the extra Allergens chip: existing allergen chips open the editor, and collapsing its dietary section closes the whole editor.

- Shortened the gathering allergen chip to Gluten while keeping Gluten-containing cereals as the form label.

- Replaced all allergen emojis/bullets with locally hosted Erudus SVGs in green; retained text labels and the MIT license.

- Highlighted outstanding reimbursements in yellow until the amount reaches zero, including during live cost previews.

- Removed per-chef Saving text; retained shared gathering feedback and inline errors.

- Removed the persistent Saved label from chef expense controls; pending-save and error feedback remain.

- Removed amount-field spinner arrows and keyboard arrow increments; grocery costs preview while typing and save on blur rather than every committed number step.

- Added grocery-cost save handling for both change and blur, explicit invalid-input feedback and a Saved confirmation.

- Preview actual chef costs, outstanding reimbursements and balance immediately while typing; show pending saves and reconcile or restore server values after saving.

- Removed the visible email field from the organizer participant editor while preserving saved email during edits and public registration requirements.

- Added a yellow, green-text Allergy badge before participant roles when retained dietary/allergy notes are present.

- Matched Role and Additional guests control heights and bottom alignment.

- Kept participant Role and Additional guests fields in two columns on mobile.

- Restored participant role labels beside names on mobile.

- Fixed stray checkbox markup, enlarged payment/reimbursement checkboxes to 32px, and allowed mobile controls to wrap without crowding labels.

- Moved Paid/Reimbursed labels before their checkboxes, aligned at the far right with full-label touch targets.

- Removed the redundant per-chef reimbursement helper line; gathering totals and expense controls remain available.

## 2026-10-14

- Reformatted and grouped `schema.ts`; added repeatable Prettier tooling. Formatting alone generates no migration.
- Added the local shared organizer login and admin overview, paginated registration/waiting lists, role/contact/comment edits, cancellations, gathering date/venue/capacity edits, and contacted-person FIFO promotion. Confirmed Saturday cutoff and gathering-day midnight/19:00 boundaries for special dates.
- Added immediate recipe publishing, search/category public pages, ordered ingredients/steps, browser-generated WebP variants in local R2, cover/order/alt-text controls and ownership/version checks. Admin writes, audit records and notification intents commit atomically. Migration 0005 applies locally.
- Browser verification covered login/logout, synthetic recipe publication, photo conversion/upload/public rendering and mobile layout. Synthetic content was removed; existing participant/gathering data was preserved. Production admin and registration remain disabled; SMTP/reset delivery and deployment remain pending.
- Admin verification: 66 automated tests, type checks and the Cloudflare adapter build pass. The registration location card follows the next gathering’s venue; changed addresses without verified coordinates use an OpenStreetMap search link rather than an incorrect embedded marker.

- Confirmed Saturday meal allocation equals confirmed participants, including volunteers. Added one-time snapshots before post-cutoff edits/cancellations and atomic FIFO waiting-list promotions constrained by role, capacity, opening time, meal ceiling and Monday midnight.
- Added a combined local privacy/waiting-list operations runner with queued participant/volunteer promotion intents. Email delivery, Monday authenticated manual actions and production cron remain pending; nothing deployed. Local verification changed no records.
- Limited simultaneous test runtimes to two after Windows Workers startup timeouts; concurrent capacity/promotion assertions remain concurrent within their tests.
- Waiting-list validation: all 51 tests pass, including an exact cutoff-crossing cancellation retry, FIFO eligibility, meal ceilings, concurrent promotion and outbox rollback. Type checks are clean.

- Limited registration to the next two gatherings. Gray dates show opening dates and remain disabled until 00:00 Amsterdam after the dinner two occurrences earlier. Server writes recheck opening against both request/database clocks and the event timestamp; undecided confirmation also respects the window. Existing registrations are retained.

- Implemented local privacy cleanup: dietary/consent purge at scheduled dinner end +24 hours and participant/linked token, receipt and email deletion at +7×24 hours, including cancelled events. Added local-only one-shot and minute-watch commands; no production cron or deployment.
- Privacy verification: 38 tests pass, covering exact boundaries, concurrent/repeated runs, restores, outbox expiry and transactional rollback. Type checks pass; an actual local cleanup found no expired records and removed nothing.

- Improved form accessibility: associated field errors, focused invalid fields/error summaries after enhanced submissions, and focused management feedback. Added full language names with larger targets, persistent copy instructions, and scroll clearance around sticky bars; compact headers avoid overflow at 320px.
- Verified consent error focus/description with a rejected synthetic submission, keyboard-visible mobile consent, and no horizontal overflow at 320px/640px. Checked key text contrast ratios (4.79:1–7.05:1). Full assistive-technology and browser zoom acceptance remain prelaunch checks.

- Agenda dates now expose one complete localized date to screen readers; decorative day/month styling and ordinal suffixes are hidden from assistive technology to avoid fragmented or duplicate announcements.

- Added English ordinal suffixes to agenda days (st/nd/rd/th, including 11th–13th); Dutch dates retain their normal format.

- Added the organizer-approved nonprofit community initiative statement to the English and Dutch homepage introduction.

- Added the organizer-supplied Instagram and Facebook links to the footer and bilingual chef copy explaining that professional chefs offer help and tips.

- Switched the optional map and location links to OpenStreetMap. Verified V39 marker coordinates with PDOK; venue overrides use an address search instead of the default marker. Updated bilingual map notices and privacy text.

- Added a bilingual note to the hero location card explaining that it opens Google Maps for directions.

- Moved the click-to-load map to the location beside the registration form; restored the compact address link in the hero.

- Added a bilingual click-to-load Google Maps location card using the effective event address. Initial rendering uses only a local decorative placeholder; address and directions remain available without loading the embed.

- Vertically centered consent labels with their checkboxes in registration and management forms.

- Added private-link copying through both the link field and an accessible copy button, with bilingual success/failure feedback and a success checkmark.

- Simplified the hero plants to larger, generic two-leaf sprouts following visual feedback.

- Replaced the hero’s jagged divider with a soft cream curve and small botanical silhouettes; mobile uses two smaller sprouts. Decorative inline SVG adds no image requests or interactive behavior.

- Added the local registration flow: bilingual Zod forms, undecided option, atomic confirmed/waitlist allocation, signed idempotent submissions, hash-only management credentials and queued email intents. Added private status/edit/confirm/cancel pages, optimistic versions and transactional mutation receipts.
- Organizer confirmed dinner-end link expiry and coordination access for waiting-list volunteers. Added local setup for the four actual dates and an ignored signing secret. SMTP, invite configuration, promotions and retention jobs remain later gates; production registration is disabled and nothing is deployed.
- Registration verification: thirty-one automated tests and type checks pass. Browser QA with synthetic data covered undecided signup, confirmation, comment editing and cancellation. The local migration applies successfully; secrets and local participant fixtures are ignored by Git.

- Investigated slow startup/return from privacy. Warm localhost homepage responses measured 60–150 ms and browser return about 200 ms; a fresh development server took about 3 seconds to start and its first privacy response about 1.8 seconds. Added targeted Vite route warmup and eager code preload on the privacy return link. Event availability still queries D1 at navigation; no stale-data cache or business-rule changes.

- Fixed slow language switching: enhanced preference save updates the localized UI immediately without a document reload or repeat event query. Per-layout locale state keeps privacy-page navigation consistent; failures restore the previous language. Native POST/redirect remains available without JavaScript. Excluded generated validation/dependency folders from dev-server watchers.
- Language fix validation: fifteen tests pass, including new preference-action cases; type checks report zero errors/warnings; browser checks verify both switch directions, privacy-page navigation and persistence after reload.

- Adopted the designer's visual direction in the existing bilingual SvelteKit homepage, with optimized supplied photos, self-hosted Fredoka/Karla, mobile layout, language persistence and an explicitly disabled registration preview. Preserved all agreed roles, deadlines and date styling; omitted invented mockup content and extra features.
- Confirmed V39 (Veemarktstraat 39, 5038 CT Tilburg) and tilburg@goesvegan.nl; added a migration that fills unset defaults without changing existing events. Added pending-review privacy summary and design adaptation notes. No deployment.
- Design validation: twelve tests and type checks pass, migration applied locally, desktop/mobile browser QA passed, and the Cloudflare adapter build passed in a clean local copy that avoids the existing dev-server output lock.

- Organizer confirmed default capacity 30; clarified four upcoming dates with the first two normal and the later two gray. Added Amsterdam-aware recurrence/deadline calculations, idempotent generation preserving cancellations/edits, public status labels, and read-only calendar previews while venue setup is incomplete. Added default-capacity migration and schedule/integration tests. No deployment.
- Verification: 12 tests and Svelte/TypeScript checks pass; capacity migration applied locally. Client/server compilation succeeds, but final adapter packaging is blocked by a Windows lock on `.svelte-kit/cloudflare` while the local development server is running.

- Read handoff instructions and all six documentation files; copied working guidance to repository root while retaining originals.
- Added architecture risk review, missing decisions and incremental delivery gates.
- Started SvelteKit, TypeScript, Tailwind, Cloudflare adapter, Drizzle schema/migrations and isolated local D1 tests.
- Added all 20 database tables, registered custom capacity triggers, eight passing tests and CI for check/test/build/local migrations. Patched dependency advisories; installation audit reports zero vulnerabilities.
- No product behavior changes, paid services, production settings or deployment.


- Combined gathering, registration and waiting-list management with next-gathering default, status-ordered colored badges and compact editors. Added one-off gatherings and organizer-only name-only guests, with explicit atomic capacity/meal overrides and preserved waiting-list priority. Added distinct No-show attendance and seven-day cleanup. Migration 0006 applies locally; synthetic browser QA data removed and existing registrations preserved.

- Refined organizer gathering management into two adjacent columns: gathering details on the left and participants on the right, stacking on mobile. Gathering selection navigates immediately; the add-unique-gathering button replaces Show beside the selector. Participant rows have zero gaps and thin dividers. Type checks and desktop/390px browser checks pass; no data changes or deployment.

- Added organizer count chips for occupied/available seats, fixed meals and per-status totals across the complete gathering. Generalized Add person wording for WhatsApp/in-person attendees using the existing name-only organizer flow. Payment-tracking workflow remains pending organizer clarification; public email requirements and all capacity/privacy rules are unchanged.

- Simplified the gathering summary to a single green occupied-seat chip and an adjacent compact starter/main/dessert budget chip. Server calculates €2/€3/€2 per confirmed person, including chefs and manual additions, without subtraction. Removed available-seat and meal-snapshot chips; preserved pricing, meal allocation and payment scope.

## 2026-10-15

- Count only confirmed people in the participant heading. Added auto-saving status dropdowns with constrained reversals, on-site paid checkbox and editable amounts, including corrections after 19:00 while identity records exist. Added additional-guest fields and atomic whole-group confirmation/wait-list behavior; capacity/meals/budgets count people and volunteer slots count lead registrants. Additive migrations 0007/0008 retain seven-day payment/group deletion. No online payment processing or deployment.
- Added cancellation-source state so status reversals cannot circumvent undecided deadlines or waiting-list contact rules. Local migrations 0007–0009 applied; 79 automated tests pass. Synthetic group/payment browser QA verified immediate updates, reversal, retained payments and mobile layout; synthetic data removed and existing participant records preserved. Nothing deployed.

- Refined mobile organizer layout: inline gathering selector/+ button, visually hidden page headings, larger right-aligned Paid checkbox and €7 amount-field steps while retaining typed cent amounts. Verified 320/390px fit and keyboard stepping; synthetic QA data removed, existing participants preserved, nothing deployed.

- Removed participant status-count chips; replaced organizer Free labels with actual chef costs and reimbursement controls. Added recorded income/cost/outstanding/final-balance summary, preserving reimbursements when costs are corrected. Migration 0010 applies locally; 81 tests and 320/390px browser checks pass. Synthetic test records removed; nothing deployed.

- Unified chef/payment amount fields with € prefixes and right alignment; removed the visible Cost label and cash-explanation paragraph. Captured desktop/mobile previews with 16 synthetic participants including 3 chefs, then removed the test gathering and participants. Type and 320/390px layout checks pass; real records preserved, nothing deployed.

- Grouped chefs first with a thicker final divider; matched expense/payment number sizes and checkbox alignment.

- Moved dietary/allergy information to a gathering-level summary; omitted person-linked dietary fields from the combined response, and simplified seat/budget chips.

- Added bilingual multi-select allergen fields to signup/private management, ingredient-only Other and preparation fields, consent validation and backward-compatible dietary storage. Gathering summaries show labeled allergen chips; all 14 categories remain available, with five animal-derived allergens collapsed for cross-contact.

- Collapsed optional dietary fields by default; combined Other/preparation text inside Other allergens, preserving existing values and opening sections for editing/errors.

- Added compact gathering dietary editing for external poll reports, with consent confirmation and separate versioned storage. Combined summaries preserve website entries; +24h hiding/deletion covers both. Local migration 0011, 89 tests, 320/375px layout verification; nothing deployed.

- Added compact status icon pickers with full-name/icon menus, keyboard navigation, accessible labels, disabled choices and native no-JavaScript fallback; existing status saves/rules preserved.

- Simplified Add person to name, additional guests and WhatsApp/Unannounced source. Removed long explanations/override-reason UI; quick additions atomically accommodate whole groups after cutoff and record source. Local migration 0012; 90 tests and type checks pass. Nothing deployed.

- Added organizer role selection and side-by-side Name/Additional guests. Organizer chefs/helpers share website role limits; chef expenses/reimbursements work across both sources. Migration 0013 local only; 92 tests and mobile/type checks pass.

- Enabled no-show from gathering-day midnight, added unpaid Missing amounts and hid cancelled financial controls. Grouped waiting/no-show/cancelled rows below the main list. Restricted new undecided/waiting choices and added atomic cutoff expiry of undecided bookings with deduplicated queued notifications. 96 tests and browser/type checks pass; no deployment.

- Replaced locale-dependent gathering datetime controls with explicit 24-hour time entry for editing and creation. Preserved Amsterdam scheduling; focused tests, type checks and mobile browser validation pass.

- Moved the dummy QR preview to the participant count and added budget copying for WhatsApp with bilingual feedback.

- Compacted announcement navigation with a search field, add icon and fuzzy title matching.

- Moved compact fuzzy search to the recipe organizer panel and retained the announcement add icon.

- Highlighted fuzzy recipe title matches and removed the redundant add-announcement button.

- Added instant fuzzy title search and highlighted matches to public recipes, with live course filtering.

- Replaced the public recipe category dropdown with responsive course filter chips.

- Moved announcement controls below the card with subtle icons and paused cycling during hover or keyboard focus.

## 2026-12-09 — staging review
- Add blog drafts/publishing/editing/deletion, latest-three homepage section and localized article pages; no starter articles.
- Show real published recipes in a responsive carousel and add bilingual community FAQ, including no takeaway.
- Extend localized SEO/sitemap/public analytics eligibility to blog and FAQ; preserve consent gates.
- Restructure Korean-style pancakes in staging with ingredients, steps, linked notes and original photo; production unchanged.

- Clarify in Dutch/English FAQ that community polls are used to choose roles; organizers check requirements rather than assign roles. Distinguish the cooking team from guests in the community introduction.

- Add Dutch/English FAQ guidance about shared washing-up after the main course and dessert, with dessert served after the first round is finished. Staging only.

- Match blog save feedback to the top-of-screen Saving/Saved toast; add clear new-post and confirmed-delete buttons.

- Add Blog/FAQ header navigation, fully clickable blog cards and a single optional blog photo with crop, replacement, deletion, alt text and draft-safe previews.

- Put recipe photos first on mobile and replace the large top gap with a compact back-link/language toolbar; preserve desktop layout.

## 2026-12-10 — staging review
- Add a full-width split recipe intro with photo-first mobile layout and a jump-to-recipe button.
- Put ingredients and preparation side by side on desktop; keep ingredient checkmarks when collapsed and offer collapse after checking all.
- Cycle existing recipe photos with manual/pause controls and reduced-motion/background safeguards.
- Browser-checked desktop/mobile layout, carousel, jump link, checkbox persistence and note backlinks using disposable local fixtures.

## 2026-12-10
- Show announcement autoplay progress along the bottom border, preserving elapsed time on hover, focus, manual pause and background tabs.
- Enlarge homepage and blog-list cards, with a two-column desktop grid and larger right-side photos; retain one column on mobile.
- Place optional recipe video tutorials above the preparation steps, preserving click-to-load privacy.
- Match homepage recipe carousel course chips to the recipe list, with course colors and icons.

- Local payment pilot: strict full-period CSV checks with Expected/Found, blocked wrong-file approval and accessible rejection feedback; synthetic correct/wrong export samples.
- Compact date-led quick signup with optional 90-day device identity memory. Replace walk-in payment demo with dated bunq requests; keep shared walk-in references separate from booking reconciliation.
- Local payment UI refinement: edge-to-edge mobile quick form with language toolbar; visible walk-in party-size stepper without displaying the bank reference. Export-date success moves into the picker; errors retain Expected/Found. Known payment exceptions show the participant directly, while unknown references retain an explicit styled selector and comparison. Approval checks and money handling remain unchanged.
- Center the walk-in quantity control with equal button columns and a flexible centered number field.
- Simplify quick registration copy: hide retention footer, keep payment deadline, identify Guest/Helper Chef role and show remaining helper places from the server.
- Make public first name optional in both signup forms and server validation; handle unnamed guests in email, review and participant lists.
- Remove the redundant place-allocation text from the admin gathering view.
- Require helper-chef first names and individual signup; hide/reset extra guests for helpers and enforce on the server. Invitees must register separately.
- Refine local participants/payments layout: collapse valid statement upload into a checked date summary; restyle participant cards, payment states and add/expand controls with reduced-motion-aware editor transitions.
- Collapse payment review into a checked ready-to-confirm summary when no CSV exceptions remain; retain outstanding-booking notices. Distinguish individual review saving from the final matched-payment confirmation.
- Tighten participant row padding and card gaps; arrange payment reference/status and amount/match on two compact lines while preserving tap targets.
- Compact mobile participant payment metadata into two aligned lines; reduce editor spacing and field padding while retaining 44px controls and paired role/guest fields.
- Align mobile participant cards to three rows: name/reference, role/amount and payment state/CSV match; retain extra payment details only when needed.
- Move mobile participant payment status to the right and remove redundant party size from payment details.
- Group the euro amount beside the participant payment-status badge.
- Place the participant amount beside their role (Guest · €7), rather than beside payment status.
- Give the role/price separator explicit equal spacing instead of relying on inline whitespace.
- Show matched payments out of the remaining pending booking total, and remove the separate outstanding-bookings disclosure.
- Keep review totals fixed to CSV row count; show matches and remaining exceptions together. Move reference guidance to accessible help, emphasize suffix letters, underline common issues and reduce mobile review typography.
- Add separate actionable help beside unknown-reference, overpayment and underpayment headings; explain partial recording, participant follow-up and unconfirmed reservations.
- Update underpayment help for late review: record received funds, leave unconfirmed and contact the participant to arrange a manual refund instead of requesting a top-up.
- Spell out the matched count as “3 out of 5”; explain the AA–ZZ suffix sequence in reference help and remove redundant counter mechanics text.
- Explain the complete payment-review workflow in help: automatic matches, manual exceptions and final confirmation updating the paid participant list without confirming unresolved bookings.
- Move the overall three-step guide beside Payment review; focus step help on export, matching and final confirmation while retaining issue-specific actions.
- Make closest-reference suggestions read-only; clarify payer selection, retain disabled review controls until selected, emphasize exception counts and expected/received amounts, and explain when to contact participants.
- Prune manual payer options to bookings not referenced elsewhere in the CSV; show the sole unmatched booking without selecting it, with an explicit Show all bookings fallback and eligibility checks.
- Explain repeated-reference exceptions beside the issue: distinguish duplicate export rows from real transfers, re-export clean statements, verify with the participant and handle refunds or split payments manually without double-counting.
- Split issue help into short Check/Action sections with bounded scrolling. Add expandable duplicate-registration advice to review help and repeated-reference help, covering one or both bookings paid and manual cancellation/refund without assuming names prove duplication.
- Show simultaneous reference and amount issues as separate headings with their own help after a booking is identified; repeated-reference help takes priority over individual recording actions.
- Warn when manual payer selection has a weaker reference match than the closest suggestion or the previous selection; retain explicit payer checks and allow legitimate corrections.
- Align the CSV-match indicator directly beneath the payment reference on desktop; retain its reference-column placement on mobile.
