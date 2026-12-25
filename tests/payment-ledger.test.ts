import {readFileSync,readdirSync} from 'node:fs';
import {Miniflare} from 'miniflare';
import {beforeAll,beforeEach,afterAll,it,expect} from 'vitest';
import {initializePayment,approvePaymentMatches,paymentBookings,approvalInput,reviewPaymentException,undoPaymentReview} from '../src/lib/server/payments/ledger';
import {cleanupPrivacy} from '../src/lib/server/privacy/cleanup';
import {register,changeRegistration} from '../src/lib/server/registrations/service';
import {createSubmissionToken} from '../src/lib/server/registrations/tokens';
import {claimNotification} from '../src/lib/server/email/production-outbox';
import {quickDinner} from '../src/lib/server/payments/quick-link';
import {queueDueReminders} from '../src/lib/server/events/reminders';
import {localInstant} from '../src/lib/server/events/schedule';

let mf:Miniflare,db:D1Database,timed:D1Database,clock:number;
const cutoff=Date.parse('2027-01-02T15:00:00Z'), starts=Date.parse('2027-01-04T18:00:00Z');
beforeAll(async()=>{
  mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',compatibilityDate:'2025-10-11',d1Databases:['DB']});db=await mf.getD1Database('DB') as unknown as D1Database;
  for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())for(const sql of readFileSync('drizzle/'+file,'utf8').split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean))await db.prepare(sql).run();
  await db.prepare("INSERT INTO admin_users (id,email,password_hash,created_at) VALUES ('admin','synthetic@example.invalid','test',0)").run();
  timed={prepare:(sql:string)=>db.prepare(sql.replaceAll("CAST(strftime('%s','now') AS INTEGER) * 1000",String(clock)).replaceAll("CAST(strftime('%s','now') AS INTEGER)*1000",String(clock))),batch:(statements:D1PreparedStatement[])=>db.batch(statements)} as D1Database;
});
beforeEach(async()=>{
  await db.prepare('DELETE FROM email_outbox').run();await db.prepare('DELETE FROM audit_events').run();await db.prepare('DELETE FROM registrations').run();await db.prepare("DELETE FROM privacy_cleanup_runs").run();await db.prepare('DELETE FROM events').run();
  clock=cutoff+1800000;
  for(const id of ['e','other'])await db.prepare("INSERT INTO events(id,occurrence_key,slug,starts_at,ends_at,venue_id,capacity,registration_cutoff,created_at)VALUES(?,?,?,?,?,'tgv-v39',30,?,0)").bind(id,id,id,starts,starts+10800000,cutoff).run();
});
afterAll(async()=>{await mf?.dispose();});
async function person(id='a',role='guest',extra=0){await db.prepare("INSERT INTO registrations(id,event_id,email_normalized,full_name,role,status,language,extra_guests,created_at,updated_at)VALUES(?,'e',?,'Synthetic guest',?,'confirmed','nl',?,0,0)").bind(id,id+'@example.invalid',role,extra).run();return initializePayment(timed,id,clock);}
const approve=(reference:string,expectedCents=700,version=0)=>({eventId:'e',bankChecked:true as const,matches:[{reference,expectedCents,version}]});

it('snapshots group amounts, makes retries stable and retries reference collisions',async()=>{
  const a=await person('a','guest',2);expect(a.expectedCents).toBe(2100);expect(a.reference).toMatch(/^TGV-[2-9A-HJ-NP-Z]{4}-[A-Z]{2}$/);
  expect(await initializePayment(timed,'a',clock)).toEqual(a);
  await db.prepare("INSERT INTO registrations(id,event_id,email_normalized,full_name,role,status,language,created_at,updated_at)VALUES('b','e','b@example.invalid','Synthetic helper','helper_chef','confirmed','nl',0,0)").run();
  let attempts=0;const b=await initializePayment(timed,'b',clock,()=>++attempts===1?a.reference:'TGV-0000000000000001');expect(attempts).toBe(2);expect(b.reference).not.toBe(a.reference);
  const exempt=await person('chef','chef');expect(exempt.state).toBe('exempt');expect(exempt.expectedCents).toBe(0);
  expect((await person('chef-group','chef',2)).expectedCents).toBe(1400);
});

it('allocates readable bank references atomically and retains the counter after deletion',async()=>{
  const [a,b]=await Promise.all([person('number-a'),person('number-b')]);
  expect(a.reference).toMatch(/^TGV-[2-9A-HJ-NP-Z]{4}-[A-Z]{2}$/);expect(b.reference).not.toBe(a.reference);
  const largest=await db.prepare('SELECT last_number FROM payment_reference_counter WHERE id=1').first<number>('last_number');
  await db.prepare("DELETE FROM registrations WHERE id IN ('number-a','number-b')").run();
  const c=await person('number-c');expect(await db.prepare('SELECT last_number FROM payment_reference_counter WHERE id=1').first('last_number')).toBe(largest!+1);expect([a.reference,b.reference]).not.toContain(c.reference);
  expect(await initializePayment(timed,'number-c',clock)).toEqual(c);
});

it('rolls back the reference counter when the surrounding transaction fails',async()=>{
  const before=await db.prepare('SELECT last_number FROM payment_reference_counter WHERE id=1').first<number>('last_number');
  await db.prepare("INSERT INTO registrations(id,event_id,email_normalized,full_name,role,status,language,created_at,updated_at)VALUES('rollback-ref','e','rollback@example.invalid','Synthetic guest','guest','confirmed','nl',0,0)").run();
  await expect(db.batch([
    db.prepare("INSERT INTO registration_payments(registration_id,reference,expected_cents,state,updated_at) VALUES('rollback-ref','',700,'pending',0)"),
    db.prepare("INSERT INTO registration_payments(registration_id,reference,expected_cents,state,updated_at) VALUES('missing-registration','',700,'pending',0)")
  ])).rejects.toThrow();
  expect(await db.prepare('SELECT last_number FROM payment_reference_counter WHERE id=1').first('last_number')).toBe(before);
  expect(await db.prepare("SELECT count(*) n FROM registration_payments WHERE registration_id='rollback-ref'").first('n')).toBe(0);
});

it('progresses reference suffixes AA, AB through AZ, BA and wraps with a fresh prefix',async()=>{
  for(const [counter,suffix] of [[0,'AA'],[1,'AB'],[25,'AZ'],[26,'BA'],[675,'ZZ'],[676,'AA']] as const){
    await db.prepare('UPDATE payment_reference_counter SET last_number=? WHERE id=1').bind(counter).run();
    const p=await person('suffix-'+counter);expect(p.reference).toMatch(/^TGV-[2-9A-HJ-NP-Z]{4}-[A-Z]{2}$/);expect(p.reference.endsWith('-'+suffix)).toBe(true);
  }
});

it('approves exact matches once and leaves existing emails untouched',async()=>{
  const p=await person();expect(await approvePaymentMatches(timed,'admin',approve(p.reference),clock)).toEqual({approved:1});
  expect(await approvePaymentMatches(timed,'admin',approve(p.reference),clock)).toEqual({approved:0});
  expect((await paymentBookings(timed,clock))[0]).toMatchObject({state:'verified',receivedCents:700,version:1});
  expect(await db.prepare('SELECT count(*) AS n FROM email_outbox').first('n')).toBe(0);
  expect(await db.prepare('SELECT count(*) AS n FROM audit_events').first('n')).toBe(1);
});

it('allows only one concurrent approval and rejects duplicate references within a batch',async()=>{
  const p=await person();const input=approve(p.reference);
  await expect(approvePaymentMatches(timed,'admin',{...input,matches:[...input.matches,...input.matches]},clock)).rejects.toThrow();
  const results=await Promise.allSettled([approvePaymentMatches(timed,'admin',input,clock),approvePaymentMatches(timed,'admin',input,clock)]);
  expect(results.filter(result=>result.status==='fulfilled').reduce((n,result)=>n+(result.status==='fulfilled'?result.value.approved:0),0)).toBe(1);
  expect((await paymentBookings(timed,clock))[0]).toMatchObject({state:'verified',receivedCents:700,version:1});
  expect(await db.prepare('SELECT count(*) AS n FROM audit_events').first('n')).toBe(1);
});

it('rejects wrong amounts, wrong dinners, stale versions, extra statement fields and unknown organizers',async()=>{
  const p=await person();
  for(const input of [approve(p.reference,701),{...approve(p.reference),eventId:'other'},approve(p.reference,700,1)])await expect(approvePaymentMatches(timed,'admin',input,clock)).rejects.toThrow();
  await expect(approvePaymentMatches(timed,'unknown',approve(p.reference),clock)).rejects.toThrow();
  expect(approvalInput.safeParse({...approve(p.reference),rawCsv:'private'}).success).toBe(false);
  expect((await paymentBookings(timed,clock))[0].state).toBe('pending');
});

it('allows early approval while retaining closed-event and two-clock end guards',async()=>{
  const p=await person();clock=cutoff-86400000;
  expect(await approvePaymentMatches(timed,'admin',approve(p.reference),clock)).toEqual({approved:1});
  const other=await person('late');clock=starts+10800000;
  await expect(approvePaymentMatches(timed,'admin',approve(other.reference),clock-1)).rejects.toMatchObject({code:'closed'});
  clock=starts+10800000-1;
  await expect(approvePaymentMatches(timed,'admin',approve(other.reference),clock+1)).rejects.toMatchObject({code:'closed'});
});

it('rolls back the full batch when a party changes between preview and write',async()=>{
  const a=await person('a'),b=await person('b');
  const racing={prepare:timed.prepare.bind(timed),batch:async(statements:D1PreparedStatement[])=>{await db.prepare("UPDATE registrations SET extra_guests=1,version=version+1 WHERE id='b'").run();return db.batch(statements);}} as D1Database;
  await expect(approvePaymentMatches(racing,'admin',{eventId:'e',bankChecked:true,matches:[{reference:a.reference,expectedCents:700,version:0},{reference:b.reference,expectedCents:700,version:0}]},clock)).rejects.toThrow();
  expect((await paymentBookings(timed,clock)).every(p=>p.state==='pending')).toBe(true);
  expect(await db.prepare('SELECT count(*) AS n FROM audit_events').first('n')).toBe(0);
});

it('does not confirm cancelled or converted bookings, and deletes the ledger with identity',async()=>{
  const p=await person();await db.prepare("UPDATE registrations SET status='cancelled',version=version+1 WHERE id='a'").run();
  await expect(approvePaymentMatches(timed,'admin',approve(p.reference),clock)).rejects.toThrow();
  await db.prepare("UPDATE registrations SET status='confirmed',role='chef',version=version+1 WHERE id='a'").run();
  await expect(approvePaymentMatches(timed,'admin',approve(p.reference),clock)).rejects.toThrow();
  await cleanupPrivacy(db,starts+10800000+604800000);
  expect(await db.prepare('SELECT count(*) AS n FROM registration_payments').first('n')).toBe(0);
});

const secret='synthetic-payment-pilot-secret-at-least-32';
async function reservation(extraGuests=0,email=crypto.randomUUID()+'@example.invalid'){
  return {eventId:'e',email,fullName:'Synthetic reservation',role:'guest' as const,language:'nl' as const,extraGuests,undecided:false,dietaryNotes:null,comments:null,dietaryConsent:false,submissionToken:await createSubmissionToken(secret)};
}
it('reserves an entire group atomically, retries once, and confirms only after approval',async()=>{
  await db.prepare("UPDATE events SET payment_pilot=1 WHERE id='e'").run();clock=cutoff-86400000;
  const input=await reservation(2),first=await register(timed,secret,input,clock,true);
  expect(first.registration.booking_state).toBe('reserved');expect(first.registration.expected_cents).toBe(2100);
  expect((await register(timed,secret,input,clock,true)).token).toBe(first.token);
  expect(await db.prepare("SELECT sum(seats) FROM confirmed_participants WHERE event_id='e'").first('sum(seats)')).toBe(3);
  expect(await claimNotification(timed,clock)).toBeNull();
  expect(await db.prepare("SELECT count(*) n FROM email_outbox WHERE template='registration_confirmed'").first('n')).toBe(0);
  clock=cutoff+1800000;
  await approvePaymentMatches(timed,'admin',approve(first.registration.payment_reference!,2100),clock);
  expect((await paymentBookings(timed,clock))[0]).toMatchObject({bookingState:'confirmed',state:'verified',receivedCents:2100});
  expect(await db.prepare("SELECT count(*) n FROM email_outbox WHERE template='registration_confirmed'").first('n')).toBe(1);
  await approvePaymentMatches(timed,'admin',approve(first.registration.payment_reference!,2100),clock);
  expect(await db.prepare("SELECT count(*) n FROM email_outbox WHERE template='registration_confirmed'").first('n')).toBe(1);
  expect(await claimNotification(timed,clock)).toBeNull();
});
it('rejects pilot bypasses, full groups, reminders and races for the final public seats',async()=>{
  await db.prepare("UPDATE events SET payment_pilot=1,capacity=9 WHERE id='e'").run();clock=cutoff-86400000;
  await expect(register(timed,secret,await reservation(),clock)).rejects.toMatchObject({code:'invalid_transition'});
  await expect(register(timed,secret,{...await reservation(),undecided:true},clock,true)).rejects.toThrow();
  const results=await Promise.allSettled([register(timed,secret,await reservation(2),clock,true),register(timed,secret,await reservation(2),clock,true)]);
  expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
  expect(await db.prepare('SELECT count(*) n FROM registrations').first('n')).toBe(1);
  expect(await db.prepare('SELECT count(*) n FROM registration_tokens').first('n')).toBe(1);
  expect(await db.prepare('SELECT count(*) n FROM registration_payments').first('n')).toBe(1);
});
it('cancels the whole reservation, prevents restoration or cash bypass and enforces the cutoff',async()=>{
  await db.prepare("UPDATE events SET payment_pilot=1 WHERE id='e'").run();clock=cutoff-86400000;
  const first=await register(timed,secret,await reservation(1),clock,true);
  await expect(db.prepare('UPDATE registrations SET paid_at=1,paid_amount_cents=1400 WHERE id=?').bind(first.registration.id).run()).rejects.toThrow('payment_pilot_review_required');
  clock=cutoff;await expect(changeRegistration(timed,first.token,'cancel',0,undefined,clock)).rejects.toMatchObject({code:'cancellation_closed'});
  clock=cutoff-1;
  await changeRegistration(timed,first.token,'cancel',0,undefined,clock);
  expect((await paymentBookings(timed,clock))[0]).toMatchObject({bookingState:'cancelled',status:'cancelled'});
  await expect(db.prepare("UPDATE registrations SET status='confirmed' WHERE id=?").bind(first.registration.id).run()).rejects.toThrow('payment_pilot_review_required');
  expect(await db.prepare("SELECT COALESCE(sum(seats),0) n FROM confirmed_participants WHERE event_id='e'").first('n')).toBe(0);
});
it('resolves exact quick-link dates and refuses a rescheduled or non-pilot dinner',async()=>{
  expect(await quickDinner(timed,'2027-01-04')).toBeNull();
  await db.prepare("UPDATE events SET occurrence_key='2027-01-04',payment_pilot=1 WHERE id='e'").run();
  expect(await quickDinner(timed,'2027-01-04')).toMatchObject({id:'e'});
  expect(await quickDinner(timed,'2027-01-18')).toBeNull();
  await db.prepare("UPDATE events SET starts_at=starts_at+86400000,ends_at=ends_at+86400000 WHERE id='e'").run();
  expect(await quickDinner(timed,'2027-01-04')).toBeNull();
});
it('keeps pilot helper slots atomic and refuses writes at the cutoff on either clock',async()=>{
  await db.prepare("UPDATE events SET payment_pilot=1 WHERE id='e'").run();clock=cutoff-86400000;
  for(let n=0;n<3;n++)await register(timed,secret,{...await reservation(),role:'helper_chef'},clock,true);
  await expect(register(timed,secret,{...await reservation(),role:'helper_chef'},clock,true)).rejects.toMatchObject({code:'full'});
  clock=cutoff;await expect(register(timed,secret,await reservation(),cutoff-1,true)).rejects.toThrow();
  clock=cutoff-1;await expect(register(timed,secret,await reservation(),cutoff,true)).rejects.toThrow();
  expect(await db.prepare('SELECT count(*) n FROM registration_payments').first('n')).toBe(3);
});
it('queues one Saturday payment reminder and suppresses legacy Sunday mail',async()=>{
  await db.prepare("UPDATE events SET payment_pilot=1 WHERE id='e'").run();clock=cutoff-86400000;
  await register(timed,secret,await reservation(),clock,true);
  clock=cutoff-21600001;await queueDueReminders(timed,clock);
  expect(await db.prepare("SELECT count(*) n FROM email_outbox WHERE template='reminder_payment'").first('n')).toBe(0);
  clock++;await queueDueReminders(timed,clock);await queueDueReminders(timed,clock);
  expect(await db.prepare("SELECT count(*) n FROM email_outbox WHERE template='reminder_payment'").first('n')).toBe(1);
  clock=cutoff+86400000;await queueDueReminders(timed,clock);
  expect(await db.prepare("SELECT count(*) n FROM email_outbox WHERE template='reminder_confirmed'").first('n')).toBe(0);
  expect(await claimNotification(timed,clock)).toBeNull();
});

it('manually links a mistyped reference once, recognises reimport and supports safe undo',async()=>{
  await db.prepare("UPDATE events SET payment_pilot=1 WHERE id='e'").run();clock=cutoff-86400000;
  const first=await register(timed,secret,await reservation(),clock,true),reference=first.registration.payment_reference!;
  const value={eventId:'e',reference,bankReference:'TGV-7K4M-ZZ',receivedCents:700,expectedCents:700,version:0,bankChecked:true as const};
  expect(await reviewPaymentException(timed,'admin',value,clock)).toEqual({reviewed:1});
  let booking=(await paymentBookings(timed,clock))[0];expect(booking).toMatchObject({bankReference:value.bankReference,state:'verified',bookingState:'confirmed',receivedCents:700});expect(booking.undoId).toBeTruthy();
  expect(await reviewPaymentException(timed,'admin',value,clock)).toEqual({reviewed:0});
  expect(await undoPaymentReview(timed,'admin',{eventId:'e',reviewId:booking.undoId!,version:booking.version},clock)).toEqual({undone:1});
  booking=(await paymentBookings(timed,clock))[0];expect(booking).toMatchObject({bankReference:null,state:'pending',bookingState:'reserved',receivedCents:0,undoId:null});
  expect(await db.prepare("SELECT count(*) n FROM email_outbox WHERE template='registration_confirmed'").first('n')).toBe(0);
  expect(await db.prepare('SELECT paid_at FROM registrations WHERE id=?').bind(first.registration.id).first('paid_at')).toBeNull();
  expect(await db.prepare('SELECT count(*) n FROM payment_reviews WHERE undone_at IS NOT NULL').first('n')).toBe(1);
});
it('records the actual overpayment, confirms the booking and excludes the excess from budgets',async()=>{
  await db.prepare("UPDATE events SET payment_pilot=1 WHERE id='e'").run();clock=cutoff-86400000;
  const first=await register(timed,secret,await reservation(),clock,true),reference=first.registration.payment_reference!;
  await reviewPaymentException(timed,'admin',{eventId:'e',reference,bankReference:reference,receivedCents:800,expectedCents:700,version:0,bankChecked:true},clock);
  const bookings=await paymentBookings(timed,clock);expect(bookings[0]).toMatchObject({state:'verified',receivedCents:800,expectedCents:700,bookingState:'confirmed'});
  const {paymentBudget}=await import('../src/lib/payments');expect(paymentBudget(bookings)).toMatchObject({receivedCents:800,starterCents:200,mainCents:300,dessertCents:200});
  expect(await db.prepare('SELECT paid_amount_cents FROM registrations WHERE id=?').bind(first.registration.id).first('paid_amount_cents')).toBe(800);
});
it('keeps a partial receipt unconfirmed, refuses overwriting it and restores it with undo',async()=>{
  await db.prepare("UPDATE events SET payment_pilot=1 WHERE id='e'").run();clock=cutoff-86400000;
  const first=await register(timed,secret,await reservation(),clock,true),reference=first.registration.payment_reference!;
  const value={eventId:'e',reference,bankReference:reference,receivedCents:600,expectedCents:700,version:0,bankChecked:true as const};
  await reviewPaymentException(timed,'admin',value,clock);
  const b=(await paymentBookings(timed,clock))[0];expect(b).toMatchObject({state:'review',receivedCents:600,bookingState:'reserved'});
  expect(await db.prepare("SELECT count(*) n FROM email_outbox WHERE template='registration_confirmed'").first('n')).toBe(0);
  await expect(reviewPaymentException(timed,'admin',{...value,receivedCents:700,version:b.version},clock)).rejects.toThrow();
  await undoPaymentReview(timed,'admin',{eventId:'e',reviewId:b.undoId!,version:b.version},clock);
  expect((await paymentBookings(timed,clock))[0]).toMatchObject({state:'pending',receivedCents:0,bookingState:'reserved'});
});
it('rejects reusing a linked bank reference, wrong dinners, stale versions and sent-confirmation undo',async()=>{
  const a=await person('a'),b=await person('b');clock=cutoff-86400000;
  const value={eventId:'e',reference:a.reference,bankReference:'TGV-7K4M-ZZ',receivedCents:700,expectedCents:700,version:0,bankChecked:true as const};
  await expect(reviewPaymentException(timed,'admin',{...value,bankReference:b.reference},clock)).rejects.toThrow();
  await expect(reviewPaymentException(timed,'admin',{...value,eventId:'other'},clock)).rejects.toThrow();
  await expect(reviewPaymentException(timed,'admin',{...value,version:1},clock)).rejects.toThrow();
  await reviewPaymentException(timed,'admin',value,clock);
  await expect(reviewPaymentException(timed,'admin',{...value,reference:b.reference},clock)).rejects.toThrow();
  const row=(await paymentBookings(timed,clock)).find(p=>p.reference===a.reference)!;
  await db.prepare("INSERT INTO email_outbox(id,idempotency_key,event_id,registration_id,recipient,template,locale,status,next_attempt_at,purge_at,created_at) VALUES('sent',?,'e','a','a@example.invalid','registration_confirmed','nl','sent',0,?,0)").bind('registration:a:payment-confirmed',starts+10800000).run();
  await expect(undoPaymentReview(timed,'admin',{eventId:'e',reviewId:row.undoId!,version:row.version},clock)).rejects.toThrow();
  expect((await paymentBookings(timed,clock)).find(p=>p.reference===a.reference)!.state).toBe('verified');
});
it('allows only one concurrent bank-reference claim and cascades review history on deletion',async()=>{
  const a=await person('claim-a'),b=await person('claim-b');clock=cutoff-86400000;
  const common={eventId:'e',bankReference:'TGV-7K4M-ZZ',receivedCents:700,expectedCents:700,version:0,bankChecked:true as const};
  const results=await Promise.allSettled([reviewPaymentException(timed,'admin',{...common,reference:a.reference},clock),reviewPaymentException(timed,'admin',{...common,reference:b.reference},clock)]);
  expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
  expect(await db.prepare('SELECT count(*) n FROM payment_reviews').first('n')).toBe(1);
  await cleanupPrivacy(db,starts+10800000+604800000);
  expect(await db.prepare('SELECT count(*) n FROM payment_reviews').first('n')).toBe(0);
});
it('provides undo for normal bulk approvals and rejects stale undo after a later review',async()=>{
  const a=await person();clock=cutoff-86400000;
  await approvePaymentMatches(timed,'admin',approve(a.reference),clock);
  const reviewed=(await paymentBookings(timed,clock))[0];
  await undoPaymentReview(timed,'admin',{eventId:'e',reviewId:reviewed.undoId!,version:reviewed.version},clock);
  expect((await paymentBookings(timed,clock))[0]).toMatchObject({receivedCents:0,state:'pending',bankReference:null});
  expect(await undoPaymentReview(timed,'admin',{eventId:'e',reviewId:reviewed.undoId!,version:reviewed.version},clock)).toEqual({undone:0});
});
it('allows a missing-character reference typo only through explicit manual review',async()=>{
  const a=await person();clock=cutoff-86400000;
  await reviewPaymentException(timed,'admin',{eventId:'e',reference:a.reference,bankReference:'TGV-7K4M-A',receivedCents:700,expectedCents:700,version:0,bankChecked:true},clock);
  expect((await paymentBookings(timed,clock))[0]).toMatchObject({bankReference:'TGV-7K4M-A',state:'verified'});
});
it('holds 24 guest places plus three helpers and three Main Chefs within thirty seats',async()=>{
  await db.prepare("UPDATE events SET payment_pilot=1 WHERE id='e'").run();clock=cutoff-86400000;
  await register(timed,secret,await reservation(23),clock,true);
  await expect(register(timed,secret,await reservation(),clock,true)).rejects.toMatchObject({code:'full'});
  for(let n=0;n<3;n++)await register(timed,secret,{...await reservation(),role:'helper_chef'},clock,true);
  await expect(register(timed,secret,{...await reservation(),role:'helper_chef'},clock,true)).rejects.toMatchObject({code:'full'});
  for(let n=0;n<3;n++)await person('main-chef-'+n,'chef');
  expect(await db.prepare("SELECT sum(seats) n FROM confirmed_participants WHERE event_id='e'").first('n')).toBe(30);
  expect(await db.prepare("SELECT count(*) n FROM confirmed_participants WHERE event_id='e' AND role='chef'").first('n')).toBe(3);
  expect(await db.prepare("SELECT count(*) n FROM confirmed_participants WHERE event_id='e' AND role='helper_chef'").first('n')).toBe(3);
});
it('requires a helper first name and an individual booking without side effects',async()=>{
  await db.prepare("UPDATE events SET payment_pilot=1 WHERE id='e'").run();clock=cutoff-86400000;
  for(const change of [{extraGuests:2},{extraGuests:1},{fullName:'   '}]){
    await expect(register(timed,secret,{...await reservation(),role:'helper_chef',...change},clock,true)).rejects.toMatchObject({code:'conflict'});
  }
  expect(await db.prepare("SELECT count(*) n FROM registrations").first('n')).toBe(0);
  await register(timed,secret,{...await reservation(),role:'helper_chef'},clock,true);
  expect(await db.prepare("SELECT extra_guests FROM registrations").first('extra_guests')).toBe(0);
});
it('does not assign a shared walk-in payment reference to a website booking',async()=>{
  const a=await person();clock=cutoff-86400000;
  await expect(reviewPaymentException(timed,'admin',{eventId:'e',reference:a.reference,bankReference:'TGV-WI-20270104',receivedCents:700,expectedCents:700,version:0,bankChecked:true},clock)).rejects.toThrow();
  expect((await paymentBookings(timed,clock))[0]).toMatchObject({state:'pending',receivedCents:0});
});
