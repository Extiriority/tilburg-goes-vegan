import { hashToken, managementToken } from '../registrations/tokens.ts';
import { hashPassword } from './password.ts';

export async function requestPasswordReset(db:D1Database,email:string,secret:string,now=Date.now()) {
  const admin=await db.prepare('SELECT id FROM admin_users WHERE email=?').bind(email.trim().toLowerCase()).first<{id:string}>();
  if (!admin) return;
  const id=crypto.randomUUID();
  const token=await managementToken(secret,id);
  await db.batch([
    db.prepare('INSERT INTO password_reset_tokens (id,admin_id,token_hash,expires_at,created_at) VALUES (?,?,?,?,?)')
      .bind(id,admin.id,await hashToken(token),now+1800000,now),
    db.prepare(`INSERT INTO email_outbox (id,idempotency_key,recipient,template,locale,next_attempt_at,purge_at,created_at)
      VALUES (?, ?, ?, 'password_reset','nl',?,?,?)`).bind(`password-reset:${id}`,`password-reset:${id}`,email.trim().toLowerCase(),now,now+1800000,now),
  ]);
}

export async function resetPassword(db:D1Database,token:string,password:string,now=Date.now()) {
  if (!/^[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(token) || password.length<12 || password.length>256) return false;
  const hash=await hashToken(token);
  const reset=await db.prepare('SELECT admin_id FROM password_reset_tokens WHERE token_hash=? AND used_at IS NULL AND expires_at>?')
    .bind(hash,now).first<{admin_id:string}>();
  if (!reset) return false;
  const passwordHash=await hashPassword(password);
  const receipt=crypto.randomUUID();
  try {
    await db.batch([
      db.prepare("UPDATE password_reset_tokens SET used_at=? WHERE token_hash=? AND used_at IS NULL AND expires_at>MAX(?,CAST(strftime('%s','now') AS INTEGER)*1000)")
        .bind(now,hash,now),
      // Failed/replayed consumption rolls back the complete transaction.
      db.prepare('INSERT INTO admin_write_receipts (id,applied,created_at) VALUES (?,changes(),?)').bind(receipt,now),
      db.prepare('UPDATE admin_users SET password_hash=? WHERE id=?').bind(passwordHash,reset.admin_id),
      db.prepare('DELETE FROM admin_sessions WHERE admin_id=?').bind(reset.admin_id),
      db.prepare('DELETE FROM password_reset_tokens WHERE admin_id=?').bind(reset.admin_id),
      db.prepare('DELETE FROM admin_write_receipts WHERE id=?').bind(receipt),
    ]);
    return true;
  } catch { return false; }
}

export async function renderPasswordReset(db:D1Database,id:string,recipient:string,secret:string,now:number) {
  const uuid=id.replace(/^password-reset:/,'');
  const reset=await db.prepare(`SELECT t.token_hash FROM password_reset_tokens t JOIN admin_users u ON u.id=t.admin_id
    WHERE t.id=? AND t.used_at IS NULL AND t.expires_at>? AND u.email=?`).bind(uuid,now,recipient).first<{token_hash:string}>();
  if (!reset) return null;
  const token=await managementToken(secret,uuid);
  if (await hashToken(token)!==reset.token_hash) return null;
  const url=`https://www.tilburggoesvegan.nl/admin/reset/${encodeURIComponent(token)}`;
  return {subject:'Wachtwoord opnieuw instellen — Tilburg Goes Vegan',body:`Stel je beheerderswachtwoord opnieuw in: ${url}\n\nDeze link is 30 minuten geldig en werkt één keer. Niet aangevraagd? Negeer deze e-mail.`,html:`<p><a href="${url}">Beheerderswachtwoord opnieuw instellen</a></p><p>Deze link is 30 minuten geldig en werkt één keer. Niet aangevraagd? Negeer deze e-mail.</p>`};
}
