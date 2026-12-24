import { z } from 'zod';
import { expectedPayment, PAYMENT_REFERENCE, type PaymentBooking } from '../../payments';
import { receipt } from '../admin/service';

const SQL_NOW="CAST(strftime('%s','now') AS INTEGER)*1000";
export class PaymentError extends Error {
  constructor(message:string,public code:'conflict'|'not_open'|'closed'='conflict'){super(message);}
}
export const approvalInput=z.object({
  eventId:z.string().min(1).max(100),
  bankChecked:z.literal(true),
  matches:z.array(z.object({reference:z.string().regex(PAYMENT_REFERENCE),expectedCents:z.number().int().positive().max(70000),version:z.number().int().nonnegative()}).strict()).min(1).max(100),
}).strict();

export async function paymentBookings(db:D1Database,now=Date.now()) {
  return (await db.prepare(`SELECT p.registration_id AS registrationId,r.event_id AS eventId,p.reference,
    p.expected_cents AS expectedCents,p.received_cents AS receivedCents,p.refunded_cents AS refundedCents,
    p.state,p.version,r.status,r.role,r.extra_guests AS extraGuests,r.full_name AS fullName,r.version AS registrationVersion
    FROM registration_payments p JOIN registrations r ON r.id=p.registration_id JOIN events e ON e.id=r.event_id
    WHERE r.anonymized_at IS NULL AND e.ends_at+604800000>MAX(?,${SQL_NOW}) ORDER BY e.starts_at,r.created_at,r.id`).bind(now).all<PaymentBooking>()).results;
}

/** Foundation helper only: public registration integration is deliberately not enabled yet. */
export async function initializePayment(db:D1Database,registrationId:string,now=Date.now(),referenceFactory=()=>`TGV-${crypto.randomUUID().replaceAll('-','').slice(0,16).toUpperCase()}`) {
  const row=await db.prepare('SELECT role,extra_guests,version FROM registrations WHERE id=? AND anonymized_at IS NULL').bind(registrationId).first<{role:string;extra_guests:number;version:number}>();
  if(!row) throw new PaymentError('Registration unavailable');
  const cents=expectedPayment(row.role,row.extra_guests);
  for(let attempt=0;attempt<5;attempt++) {
    const ref=referenceFactory();if(!PAYMENT_REFERENCE.test(ref)) throw new PaymentError('Invalid reference');
    try {
      await db.prepare(`INSERT INTO registration_payments (registration_id,reference,expected_cents,state,updated_at)
        SELECT id,?,?,?,? FROM registrations r WHERE id=? AND version=? AND role=? AND extra_guests=? AND status='confirmed'
          AND EXISTS(SELECT 1 FROM events e WHERE e.id=r.event_id AND e.ends_at+604800000>MAX(?,${SQL_NOW}))
        ON CONFLICT(registration_id) DO NOTHING`).bind(ref,cents,cents===0?'exempt':'pending',now,registrationId,row.version,row.role,row.extra_guests,now).run();
      const saved=await db.prepare('SELECT reference,expected_cents AS expectedCents,state FROM registration_payments WHERE registration_id=?').bind(registrationId).first<{reference:string;expectedCents:number;state:string}>();
      if(!saved) throw new PaymentError('Registration changed');
      return saved;
    } catch(error) {
      if(String(error).includes('registration_payments.reference')) continue;
      throw error;
    }
  }
  throw new PaymentError('Could not allocate a unique payment reference');
}

/** Raw CSV/IBAN/name data never reaches this API. Verification is the organizer's assertion. */
export async function approvePaymentMatches(db:D1Database,adminId:string,input:z.infer<typeof approvalInput>,now=Date.now()) {
  const parsed=approvalInput.parse(input);
  if(new Set(parsed.matches.map(m=>m.reference)).size!==parsed.matches.length) throw new PaymentError('Duplicate approvals');
  const admin=await db.prepare('SELECT id FROM admin_users WHERE id=?').bind(adminId).first();
  if(!admin) throw new PaymentError('Organizer required');
  const event=await db.prepare(`SELECT registration_cutoff,ends_at,status,${SQL_NOW} AS database_now FROM events WHERE id=?`).bind(parsed.eventId).first<{registration_cutoff:number;ends_at:number;status:string;database_now:number}>();
  if(!event || event.status!=='scheduled' || Math.max(now,event.database_now)>=event.ends_at) throw new PaymentError('Dinner is closed','closed');
  if(Math.min(now,event.database_now)<event.registration_cutoff+1800000) throw new PaymentError('Review is not open yet','not_open');
  const rows=await paymentBookings(db,now), statements:D1PreparedStatement[]=[];
  let approved=0;
  for(const match of parsed.matches) {
    const row=rows.find(b=>b.reference===match.reference && b.eventId===parsed.eventId);
    if(!row || row.status!=='confirmed' || row.expectedCents!==match.expectedCents || expectedPayment(row.role,row.extraGuests)!==row.expectedCents) throw new PaymentError('Preview changed; reload');
    if(row.state==='verified' && row.receivedCents===match.expectedCents) continue;
    if(row.version!==match.version || !['pending','review'].includes(row.state)) throw new PaymentError('Preview changed; reload');
    statements.push(db.prepare(`UPDATE registration_payments SET received_cents=expected_cents,state='verified',verified_at=?,updated_at=?,version=version+1
      WHERE reference=? AND version=? AND expected_cents=? AND state IN ('pending','review')
      AND EXISTS(SELECT 1 FROM registrations r JOIN events e ON e.id=r.event_id WHERE r.id=registration_id
        AND r.event_id=? AND r.status='confirmed' AND r.version=? AND r.role=? AND r.extra_guests=? AND r.anonymized_at IS NULL AND e.status='scheduled'
        AND e.registration_cutoff+1800000<=MIN(?,${SQL_NOW}) AND e.ends_at>MAX(?,${SQL_NOW}))`)
      .bind(now,now,match.reference,match.version,match.expectedCents,parsed.eventId,row.registrationVersion,row.role,row.extraGuests,now,now),receipt(db,now));
    approved++;
  }
  if(statements.length) {
    // Only action + event + organizer in the audit: no references, names or amounts.
    statements.push(db.prepare('INSERT INTO audit_events (id,admin_id,event_id,action,created_at) VALUES (?,?,?,?,?)').bind(crypto.randomUUID(),adminId,parsed.eventId,'payment_matches_approved',now));
    try {await db.batch(statements);} catch {throw new PaymentError('Approval was not saved; reload the preview');}
  }
  return {approved};
}
