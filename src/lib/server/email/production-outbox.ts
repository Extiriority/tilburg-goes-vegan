import { hashToken, managementToken } from '../registrations/tokens.ts';
import { notificationApplicable, organizerTemplates, renderNotification } from './notifications.ts';
import { renderPasswordReset } from '../admin/reset.ts';
import { renderRegistrationSummary } from './registration-summary.ts';

export async function claimNotification(db: D1Database, now: number) {
  // An expired sending lease has unknown delivery status: hold for review,
  // never resend automatically and risk a duplicate.
  await db.prepare("UPDATE email_outbox SET status='failed',lease_until=NULL WHERE status='sending' AND lease_until<=?").bind(now).run();
  return db.prepare(`UPDATE email_outbox SET status='sending',attempts=attempts+1,lease_until=?
    WHERE id=(SELECT id FROM email_outbox WHERE status='pending' AND NOT EXISTS(SELECT 1 FROM registration_payments p WHERE p.registration_id=email_outbox.registration_id AND p.booking_state IS NOT NULL) AND next_attempt_at<=? AND purge_at>? AND attempts<3 ORDER BY created_at,id LIMIT 1)
    RETURNING id,attempts,locale,template,recipient`)
    .bind(now + 120000, now, now).first<{id: string; attempts: number; locale: 'en' | 'nl'; template: string; recipient: string}>();
}

export async function renderClaimedNotification(db: D1Database, claim: {id:string; attempts:number; locale:'en'|'nl'; template:string; recipient:string}, secret: string, now: number, invite?: string) {
  if (claim.template==='registration_summary') return renderRegistrationSummary(db,claim,now);
  if (claim.template==='password_reset') {
    const message = await renderPasswordReset(db,claim.id,claim.recipient,secret,now);
    return message ? {...message, replyTo: undefined as string | undefined} : null;
  }
  const organizer = organizerTemplates.includes(claim.template);
  const row = await db.prepare(`SELECT r.id,r.full_name,r.email_normalized,r.role,r.status,r.extra_guests,r.comments,
    e.starts_at,e.ends_at,e.status AS event_status,v.name AS venue,v.address,t.token_hash,t.expires_at,t.revoked_at
    FROM email_outbox o JOIN registrations r ON r.id=o.registration_id AND r.event_id=o.event_id
    JOIN events e ON e.id=r.event_id JOIN venues v ON v.id=e.venue_id
    LEFT JOIN registration_tokens t ON t.id=r.id
    WHERE o.id=? AND o.attempts=? AND o.status='sending' AND o.purge_at>? AND r.anonymized_at IS NULL AND e.ends_at+604800000>?
      AND (o.recipient=r.email_normalized OR o.recipient IN (
        SELECT organizer_email FROM settings WHERE id=1 UNION SELECT value FROM settings,json_each(COALESCE(additional_recipients,'[]')) WHERE settings.id=1))`)
    .bind(claim.id, claim.attempts, now, now).first<{
      id:string; full_name:string; email_normalized:string; role:string; status:string; extra_guests:number; comments:string|null;
      starts_at:number; ends_at:number; event_status:string; venue:string; address:string;
      token_hash:string|null; expires_at:number|null; revoked_at:number|null;
    }>();
  if (!row || (!organizer && claim.recipient !== row.email_normalized) || !notificationApplicable(claim.template, row.status, row.event_status)) return null;
  let url: string | undefined;
  if (organizer) url = 'https://www.tilburggoesvegan.nl/admin/events';
  else if (row.token_hash && row.revoked_at === null && (row.expires_at ?? 0) > now && row.ends_at > now) {
    const token = await managementToken(secret, row.id);
    if (await hashToken(token) !== row.token_hash) return null;
    url = `https://www.tilburggoesvegan.nl/registration/manage/${encodeURIComponent(token)}`;
  }
  if (['reminder_confirmed','reminder_undecided'].includes(claim.template) && now >= row.starts_at) return null;
  let coordination: string | undefined;
  if (!organizer && ['confirmed','waiting_list'].includes(row.status) && invite) {
    try { const parsed = new URL(invite); if (parsed.protocol === 'https:' && parsed.hostname === 'chat.whatsapp.com') coordination = parsed.href; } catch { /* No invalid invitations in messages. */ }
  }
  const message = renderNotification({ template:claim.template, locale:claim.locale, fullName:row.full_name, startsAt:row.starts_at,
    venue:row.venue, address:row.address, role:row.role, extraGuests:row.extra_guests, status:row.status, url, organizer, invite:coordination, email:row.email_normalized, comments:organizer ? row.comments : undefined });
  return message ? { ...message, replyTo: organizer && ['organizer_signup','organizer_cancellation'].includes(claim.template) ? row.email_normalized : undefined } : null;
}

export async function finishNotification(db:D1Database, claim:{id:string;attempts:number}, outcome:'accepted'|'temporary'|'permanent'|'uncertain'|'obsolete', now:number) {
  const retry = outcome === 'temporary' && claim.attempts < 3;
  const status = outcome === 'accepted' ? 'sent' : retry ? 'pending' : 'failed';
  await db.batch([
    db.prepare(`INSERT INTO email_attempts (id,outbox_id,attempted_at,outcome_code) SELECT ?,id,?,? FROM email_outbox WHERE id=? AND attempts=? AND status='sending'`)
      .bind(crypto.randomUUID(),now,outcome,claim.id,claim.attempts),
    db.prepare(`UPDATE email_outbox SET status=?,sent_at=?,next_attempt_at=?,lease_until=NULL WHERE id=? AND attempts=? AND status='sending'`)
      .bind(status,outcome==='accepted'?now:null,retry?now+60000*2**(claim.attempts-1):now,claim.id,claim.attempts),
  ]);
}
