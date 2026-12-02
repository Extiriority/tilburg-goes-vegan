# Branches and releases

`dev` is development, `staging` deploys the private test site, and `main` is
production. Promote through pull requests: dev → staging → main. Every push
and pull request runs type checks, tests, local migrations and a build. Only
successful pushes to staging/main deploy. Concurrent deployments to the same
environment run in order; an active deployment is not cancelled mid-migration.

Successful deployments receive a GitHub release/tag such as
`v2026.12.02.42` or `v2026.12.02.42-staging`. The date uses Europe/Amsterdam;
the final number is the workflow run number, not a daily counter. Versions
identify deployed commits, without changing package.json on every release.

## GitHub setup

Create GitHub environments named `staging` and `production`. Restrict their
deployment branches to staging and main respectively. Require a reviewer for
production when available. Protect main against direct pushes and require the
foundation verification job before merging. Disable any duplicate Cloudflare
Git build integration so there is only one deployment owner.

Each environment needs the `CLOUDFLARE_API_TOKEN` secret, restricted to the
account's Workers deployments and D1 migrations, and these environment variables:

- `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare account ID.
- `CLOUDFLARE_D1_DATABASE_ID`: the environment's own D1 UUID.
- Staging only: `STAGING_ORIGIN`, `ACCESS_ISSUER`, `ACCESS_AUDIENCE` matching
  the existing All traffic Access application.
- Production only: `PRODUCTION_READY=true` **after the launch work below**.

Configs are generated into an ignored file. They bind staging to tgv-staging /
tgv-media-staging and production to tgv-production / tgv-media-production.
Create these resources before deployment; never point production at the test DB.
Set MANAGEMENT_TOKEN_SECRET directly as a separate Worker secret in each
environment before launch. Deployment preserves existing Worker secrets. SMTP
passwords and organizer passwords must not be put into GitHub variables or Git.

The website workflow does not deploy the separate staging mail Worker or copy
its restricted recipients/secrets into production. That Worker remains managed
as described in STAGING.md. Production deploys a separate private
tilburg-goes-vegan-operations Worker, scheduled every minute. Set its
MANAGEMENT_TOKEN_SECRET to the production website's signing secret, and set
MAILGUN_SMTP_USERNAME and MAILGUN_SMTP_PASSWORD as Worker secrets. Only the
verified EU SMTP login is accepted. Optional WHATSAPP_INVITE_URL belongs in
secrets on both production Workers. Never transfer staging signing keys.

## First production launch remains gated

Production registration/admin require APP_ENV=production, PRODUCTION_ENABLED=true
and the exact public origin; the generator enables these only after
PRODUCTION_READY=true is configured. The private operations Worker runs cleanup,
recurrence, cutoff cancellation, waiting-list processing and reminder queuing
before attempting SMTP. It sends supported participant and organizer templates,
including one-time password-reset links, without logging bodies/credentials.
Temporary rejections retry; uncertain delivery is held for organizer review at
/admin/email-failures. Unknown/stale intents are held rather than guessed.

Public registration/management writes have atomic ten-minute keyed-IP limits;
no raw IP is stored and cleanup removes expired keys. Reset requests are limited
and return the same response for unknown addresses. Reset links expire after
30 minutes, work once and invalidate all sessions. The existing global login
limit remains five attempts per fifteen minutes.

Provision schema with remote migrations, then run
`node --experimental-strip-types scripts/setup-production.mjs --provision`
using the generated production config. This inserts six upcoming dates and a
fresh organizer account, preserves existing passwords and never copies test
participants. Credentials/signing secret are generated in ignored .env.production-*
files and are never printed. Bootstrap is separate from ongoing deployments.

Before setting PRODUCTION_READY in GitHub, verify Worker secrets, live SMTP and
cron behavior, backup/restore, the bilingual privacy notice and final content.
The public domain cutover remains a separate launch operation.

## Backup and recovery

The backup workflow exports production D1 daily at 02:15 UTC into a temporary
runner file, uploads it to private EU tgv-backups-production under database/,
and removes the runner copy even on failure. No SQL artifact is published.
GitHub runs scheduled workflows from its default branch: main must be the
repository default branch for this schedule. Failed runs appear in Actions.
Thirty-day expiry for database/ backups was explicitly approved and enabled
on 2 December 2026. Other bucket prefixes are not covered by that rule.

Restore only while PRODUCTION_ENABLED is disabled on both website and operations
Workers. Restore into an isolated D1 database first, run cleanupPrivacy before
any public traffic/mail, verify integrity/counts and migrate forward. Never restore
directly into a live database. Reapply cleanup to restored data even if cleanup
receipts already exist. Check externally retained mail/logs separately; logical
database deletion does not erase previously delivered messages or backups.

D1 exports can contain rows before their referenced tables are created. Before
importing into the empty isolated database, run
`python scripts/prepare-backup-restore.py original.sql prepared.sql` (Python 3,
standard library only). It preserves the original, creates schema before data,
and rejects unexpected statements rather than silently dropping them. Import
prepared.sql, check `PRAGMA foreign_key_check` and counts, then run cleanup.
The initial production export was restored successfully using this procedure.

## Replacing the demo

Production config declares www.tilburggoesvegan.nl as a Worker Custom Domain.
Record the old www DNS target before cutover. An existing www CNAME must be
removed/replaced when attaching the Custom Domain; Cloudflare manages the new
DNS record and certificate. Coordinate the short cutover with the domain owner.
Leave Mailgun TXT/MX/DKIM/DMARC records untouched. The old server's demo files
remain available to its owner; no FTP upload or deletion is needed.

After cutover verify HTTPS, /nl/, /en/, robots.txt, sitemap.xml, admin login,
registration and email/private links. Configure the bare domain redirect to www
separately. If cutover fails, detach the new Custom Domain and restore the saved
www DNS record. For application rollback redeploy a known-good commit; do not
automatically reverse database migrations. Review migration compatibility first.
