import { z } from 'zod';
import { expectedPayment, PAYMENT_REFERENCE, BANK_REFERENCE,WALK_IN_REFERENCE,type PaymentBooking } from '../../payments';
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

export const manualReviewInput=z.object({eventId:z.string().min(1).max(100),reference:z.string().regex(PAYMENT_REFERENCE),
  bankReference:z.string().regex(BANK_REFERENCE),receivedCents:z.number().int().positive().max(70000),
  expectedCents:z.number().int().positive().max(70000),version:z.number().int().nonnegative(),bankChecked:z.literal(true)}).strict();
export const undoReviewInput=z.object({eventId:z.string().min(1).max(100),reviewId:z.uuid(),version:z.number().int().nonnegative()}).strict();

function reviewSnapshot(db:D1Database,row:PaymentBooking,now:number){
  return db.prepare(`INSERT INTO payment_reviews(id,registration_id,previous_state,previous_booking_state,previous_received_cents,
    previous_bank_reference,previous_paid_at,previous_paid_amount_cents,applied_version,created_at)
    SELECT ?,r.id,p.state,p.booking_state,p.received_cents,p.bank_reference,r.paid_at,r.paid_amount_cents,p.version+1,?
    FROM registration_payments p JOIN registrations r ON r.id=p.registration_id WHERE r.id=? AND p.version=?`)
    .bind(crypto.randomUUID(),now,row.registrationId,row.version);
}
async function reviewContext(db:D1Database,adminId:string,eventId:string,now:number){
  if(!await db.prepare('SELECT id FROM admin_users WHERE id=?').bind(adminId).first())throw new PaymentError('Organizer required');
  const event=await db.prepare(`SELECT registration_cutoff,status,ends_at,${SQL_NOW} AS database_now FROM events WHERE id=?`).bind(eventId)
    .first<{registration_cutoff:number;status:string;ends_at:number;database_now:number}>();
  if(!event || event.status!=='scheduled' || Math.max(now,event.database_now)>=event.ends_at)throw new PaymentError('Dinner is closed','closed');
  return event;
}
function reviewAudit(db:D1Database,adminId:string,eventId:string,action:string,now:number){
  return db.prepare('INSERT INTO audit_events(id,admin_id,event_id,action,created_at) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),adminId,eventId,action,now);
}

/** Organizer assertion only; no automatic fuzzy assignment or raw statement upload. */
export async function reviewPaymentException(db:D1Database,adminId:string,input:z.infer<typeof manualReviewInput>,now=Date.now()){
  const value=manualReviewInput.parse(input),event=await reviewContext(db,adminId,value.eventId,now);
  if(WALK_IN_REFERENCE.test(value.bankReference))throw new PaymentError('Record shared walk-in payments with walk-ins, not website bookings');
  const rows=await paymentBookings(db,now),row=rows.find(b=>b.eventId===value.eventId && b.reference===value.reference);
  if(!row || row.status!=='confirmed' || row.expectedCents!==value.expectedCents || expectedPayment(row.role,row.extraGuests)!==row.expectedCents)throw new PaymentError('Booking changed');
  if(await db.prepare('SELECT 1 FROM registration_payments WHERE registration_id<>? AND (reference=? OR bank_reference=?)').bind(row.registrationId,value.bankReference,value.bankReference).first())throw new PaymentError('Reference belongs to another booking');
  if(row.bankReference===value.bankReference && row.receivedCents===value.receivedCents && ['verified','review'].includes(row.state))return {reviewed:0};
  if(row.receivedCents>0)throw new PaymentError('Undo the previous review before replacing an amount');
  if(row.version!==value.version || !['pending','review'].includes(row.state))throw new PaymentError('Preview changed');
  const verified=value.receivedCents>=row.expectedCents;
  const statements=[reviewSnapshot(db,row,now),db.prepare(`UPDATE registration_payments SET bank_reference=?,received_cents=?,state=?,
    booking_state=CASE WHEN booking_state IS NULL THEN NULL WHEN ? THEN 'confirmed' ELSE 'reserved' END,
    verified_at=?,updated_at=?,version=version+1 WHERE registration_id=? AND version=? AND state IN ('pending','review') AND refunded_cents=0
    AND NOT EXISTS(SELECT 1 FROM registration_payments other WHERE other.registration_id<>registration_payments.registration_id AND other.reference=?)
    AND EXISTS(SELECT 1 FROM registrations r JOIN events e ON e.id=r.event_id WHERE r.id=registration_id AND r.version=?
      AND r.status='confirmed' AND r.anonymized_at IS NULL AND e.id=? AND e.status='scheduled' AND e.ends_at>MAX(?,${SQL_NOW}))`)
    .bind(value.bankReference,value.receivedCents,verified?'verified':'review',verified?1:0,verified?now:null,now,row.registrationId,row.version,value.bankReference,row.registrationVersion,value.eventId,now),receipt(db,now),
    db.prepare('UPDATE registrations SET paid_at=?,paid_amount_cents=?,updated_at=?,version=version+1 WHERE id=? AND version=?')
      .bind(now,value.receivedCents,now,row.registrationId,row.registrationVersion),receipt(db,now)];
  if(verified && row.bookingState==='reserved')statements.push(confirmationIntent(db,row,now));
  statements.push(reviewAudit(db,adminId,value.eventId,Math.min(now,event.database_now)<event.registration_cutoff+1800000?'payment_exception_reviewed_early':'payment_exception_reviewed',now));
  try{await db.batch(statements);}catch{throw new PaymentError('Review changed; reload');}
  return {reviewed:1};
}
function confirmationIntent(db:D1Database,row:PaymentBooking,now:number){
  return db.prepare(`INSERT INTO email_outbox(id,idempotency_key,event_id,registration_id,recipient,template,locale,status,next_attempt_at,purge_at,created_at)
    SELECT ?,?,r.event_id,r.id,r.email_normalized,'registration_confirmed',r.language,'pending',?,e.ends_at+604800000,? FROM registrations r JOIN events e ON e.id=r.event_id WHERE r.id=?
    ON CONFLICT(idempotency_key) DO NOTHING`).bind(crypto.randomUUID(),`registration:${row.registrationId}:payment-confirmed`,now,now,row.registrationId);
}

export async function undoPaymentReview(db:D1Database,adminId:string,input:z.infer<typeof undoReviewInput>,now=Date.now()){
  const value=undoReviewInput.parse(input);await reviewContext(db,adminId,value.eventId,now);
  const previous=await db.prepare(`SELECT q.*,r.event_id FROM payment_reviews q JOIN registrations r ON r.id=q.registration_id WHERE q.id=? AND r.event_id=?`)
    .bind(value.reviewId,value.eventId).first<{registration_id:string;previous_state:string;previous_booking_state:string|null;previous_received_cents:number;previous_bank_reference:string|null;
      previous_paid_at:number|null;previous_paid_amount_cents:number|null;applied_version:number;undone_at:number|null}>();
  if(!previous)throw new PaymentError('Review unavailable');if(previous.undone_at!==null)return {undone:0};
  const row=(await paymentBookings(db,now)).find(b=>b.registrationId===previous.registration_id);
  if(!row || row.status!=='confirmed' || row.version!==value.version || row.version!==previous.applied_version || row.refundedCents)throw new PaymentError('Payment changed');
  const key=`registration:${row.registrationId}:payment-confirmed`;
  const statements=[db.prepare(`UPDATE registration_payments SET state=?,booking_state=?,received_cents=?,bank_reference=?,verified_at=NULL,version=version+1,updated_at=?
    WHERE registration_id=? AND version=? AND refunded_cents=0 AND NOT EXISTS(SELECT 1 FROM email_outbox WHERE idempotency_key=? AND status IN ('sent','sending'))
    AND EXISTS(SELECT 1 FROM registrations r JOIN events e ON e.id=r.event_id WHERE r.id=registration_id AND r.version=? AND r.status='confirmed'
      AND r.anonymized_at IS NULL AND e.id=? AND e.status='scheduled' AND e.ends_at>MAX(?,${SQL_NOW}))`)
    .bind(previous.previous_state,previous.previous_booking_state,previous.previous_received_cents,previous.previous_bank_reference,now,row.registrationId,row.version,key,row.registrationVersion,value.eventId,now),receipt(db,now),
    db.prepare('UPDATE registrations SET paid_at=?,paid_amount_cents=?,version=version+1,updated_at=? WHERE id=? AND version=?')
      .bind(previous.previous_paid_at,previous.previous_paid_amount_cents,now,row.registrationId,row.registrationVersion),receipt(db,now),
    db.prepare('UPDATE payment_reviews SET undone_at=? WHERE id=? AND undone_at IS NULL').bind(now,value.reviewId),receipt(db,now),
    db.prepare("DELETE FROM email_outbox WHERE idempotency_key=? AND status NOT IN ('sent','sending')").bind(key),
    reviewAudit(db,adminId,value.eventId,'payment_review_undone',now)];
  try{await db.batch(statements);}catch{throw new PaymentError('Undo unavailable; payment or message changed');}
  return {undone:1};
}

export async function paymentBookings(db:D1Database,now=Date.now()) {
  return (await db.prepare(`SELECT p.registration_id AS registrationId,r.event_id AS eventId,p.reference,
    p.expected_cents AS expectedCents,p.received_cents AS receivedCents,p.refunded_cents AS refundedCents,
    p.bank_reference AS bankReference,(SELECT q.id FROM payment_reviews q WHERE q.registration_id=p.registration_id AND q.applied_version=p.version AND q.undone_at IS NULL ORDER BY q.created_at DESC LIMIT 1) AS undoId,p.state,p.version,p.booking_state AS bookingState,r.status,r.role,r.extra_guests AS extraGuests,r.full_name AS fullName,r.version AS registrationVersion
    FROM registration_payments p JOIN registrations r ON r.id=p.registration_id JOIN events e ON e.id=r.event_id
    WHERE r.anonymized_at IS NULL AND e.ends_at+604800000>MAX(?,${SQL_NOW}) ORDER BY e.starts_at,r.created_at,r.id`).bind(now).all<PaymentBooking>()).results;
}

/** Initialize a ledger without changing an existing booking lifecycle. */
export async function initializePayment(db:D1Database,registrationId:string,now=Date.now(),referenceFactory?:()=>string) {
  const row=await db.prepare('SELECT role,extra_guests,version FROM registrations WHERE id=? AND anonymized_at IS NULL').bind(registrationId).first<{role:string;extra_guests:number;version:number}>();
  if(!row) throw new PaymentError('Registration unavailable');
  const cents=expectedPayment(row.role,row.extra_guests);
  for(let attempt=0;attempt<5;attempt++) {
    const ref=referenceFactory?.()??'';if(ref && !PAYMENT_REFERENCE.test(ref)) throw new PaymentError('Invalid reference');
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

  const rows=await paymentBookings(db,now), statements:D1PreparedStatement[]=[];
  let approved=0;
  for(const match of parsed.matches) {
    const row=rows.find(b=>b.reference===match.reference && b.eventId===parsed.eventId);
    if(!row || row.status!=='confirmed' || row.expectedCents!==match.expectedCents || expectedPayment(row.role,row.extraGuests)!==row.expectedCents) throw new PaymentError('Preview changed; reload');
    if(row.state==='verified' && row.receivedCents===match.expectedCents) continue;
    if(row.receivedCents>0)throw new PaymentError('Existing receipt requires manual review');
    if(row.version!==match.version || !['pending','review'].includes(row.state)) throw new PaymentError('Preview changed; reload');
    statements.push(reviewSnapshot(db,row,now),db.prepare(`UPDATE registration_payments SET bank_reference=reference,received_cents=expected_cents,state='verified',verified_at=?,updated_at=?,version=version+1,booking_state=CASE WHEN booking_state='reserved' THEN 'confirmed' ELSE booking_state END
      WHERE reference=? AND version=? AND expected_cents=? AND state IN ('pending','review')
      AND EXISTS(SELECT 1 FROM registrations r JOIN events e ON e.id=r.event_id WHERE r.id=registration_id
        AND r.event_id=? AND r.status='confirmed' AND r.version=? AND r.role=? AND r.extra_guests=? AND r.anonymized_at IS NULL AND e.status='scheduled'
        AND e.ends_at>MAX(?,${SQL_NOW}))`)
      .bind(now,now,match.reference,match.version,match.expectedCents,parsed.eventId,row.registrationVersion,row.role,row.extraGuests,now),receipt(db,now));
    statements.push(db.prepare('UPDATE registrations SET paid_at=?,paid_amount_cents=?,version=version+1,updated_at=? WHERE id=? AND version=?').bind(now,match.expectedCents,now,row.registrationId,row.registrationVersion),receipt(db,now));
    if(row.bookingState==='reserved')statements.push(db.prepare(`INSERT INTO email_outbox(id,idempotency_key,event_id,registration_id,recipient,template,locale,status,next_attempt_at,purge_at,created_at)
      SELECT ?,?,r.event_id,r.id,r.email_normalized,'registration_confirmed',r.language,'pending',?,e.ends_at+604800000,? FROM registrations r JOIN events e ON e.id=r.event_id WHERE r.id=?
      ON CONFLICT(idempotency_key) DO NOTHING`).bind(crypto.randomUUID(),`registration:${row.registrationId}:payment-confirmed`,now,now,row.registrationId));
    approved++;
  }
  if(statements.length) {
    // Only action + event + organizer in the audit: no references, names or amounts.
    statements.push(db.prepare('INSERT INTO audit_events (id,admin_id,event_id,action,created_at) VALUES (?,?,?,?,?)').bind(crypto.randomUUID(),adminId,parsed.eventId,'payment_matches_approved',now));
    try {await db.batch(statements);} catch {throw new PaymentError('Approval was not saved; reload the preview');}
  }
  return {approved};
}
