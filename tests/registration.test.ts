import { readFileSync, readdirSync } from 'node:fs';
import { Miniflare } from 'miniflare';
import { beforeEach, afterEach, expect, it } from 'vitest';
import { register, changeRegistration, getManagedRegistration } from '../src/lib/server/registrations/service';
import { createSubmissionToken, hashToken, managementToken, verifySubmissionToken } from '../src/lib/server/registrations/tokens';
import { registrationInput, detailsInput } from '../src/lib/server/registrations/validation';
import { claimLocalConfirmation, finishLocalConfirmation } from '../src/lib/server/email/local-outbox';
import { deleteParticipant } from '../src/lib/server/privacy/delete-participant';
import { claimNotification, renderClaimedNotification, finishNotification } from '../src/lib/server/email/production-outbox';
import { cancelRegistration } from '../src/lib/server/admin/service';
import { allowPublicWrite } from '../src/lib/server/request-limits';
import { runOperations } from '../src/lib/server/operations';
import { requestPasswordReset,resetPassword,renderPasswordReset } from '../src/lib/server/admin/reset';

const secret='test-only-key-not-for-production-use-123456789';
let mf: Miniflare;
let db: D1Database;
let now: number;
beforeEach(async () => {
  now=Date.now();
  mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',compatibilityDate:'2025-10-11',d1Databases:['DB']});
  db=await mf.getD1Database('DB') as unknown as D1Database;
  for (const file of readdirSync('drizzle').filter(file=>file.endsWith('.sql')).sort()) {
    for (const statement of readFileSync(`drizzle/${file}`,'utf8').split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean)) await db.prepare(statement).run();
  }
  // Most state-machine tests isolate participant mail; organizer delivery is tested explicitly below.
  await db.prepare('UPDATE settings SET organizer_email=NULL,additional_recipients=NULL WHERE id=1').run();
  await db.prepare("INSERT INTO events (id,occurrence_key,slug,starts_at,ends_at,venue_id,capacity,registration_cutoff,created_at) VALUES ('e','test-occurrence','test-event',?,?,'tgv-v39',30,?,?)").bind(now+14*86400000,now+14*86400000+10800000,now+12*86400000,now).run();
});
afterEach(async()=>{await mf?.dispose();});
const input=async(email='test@example.invalid',role:'guest'|'chef'|'helper_chef'='guest',undecided=false)=>({...registrationInput.parse({eventId:'e',fullName:'Test person',email,role:role==='chef'?'guest':role,language:'nl',undecided,dietaryNotes:'',dietaryConsent:false,comments:'',submissionToken:await createSubmissionToken(secret)}),role});
const n=async(table:string,where='1=1')=>(await db.prepare(`SELECT count(*) AS n FROM ${table} WHERE ${where}`).first<{n:number}>())!.n;

it('claims production messages once and holds uncertain sends without exposing another participant link', async () => {
  const person=await register(db,secret,await input(),now);
  const claims=await Promise.all([claimNotification(db,now),claimNotification(db,now)]);
  expect(claims.filter(Boolean)).toHaveLength(1);
  const claim=claims.find(Boolean)!;
  const mail=await renderClaimedNotification(db,claim,secret,now);
  expect(mail?.body).toContain('https://www.tilburggoesvegan.nl/registration/manage/'+person.token);
  await finishNotification(db,claim,'uncertain',now);
  expect(await claimNotification(db,now+600000)).toBeNull();
  expect(await n('email_attempts',"outcome_code='uncertain'")).toBe(1);
});

it('suppresses an obsolete production confirmation after cancellation and sends the cancellation', async () => {
  const person=await register(db,secret,await input(),now);
  const old=(await claimNotification(db,now))!;
  await changeRegistration(db,person.token,'cancel',0,undefined,now+1);
  expect(await renderClaimedNotification(db,old,secret,now+2)).toBeNull();
  await finishNotification(db,old,'obsolete',now+2);
  const cancel=(await claimNotification(db,now+3))!;
  expect(cancel.template).toBe('registration_cancel');
  expect((await renderClaimedNotification(db,cancel,secret,now+3))?.body).toContain('geannuleerd');
});

it('bounds concurrent public writes without storing IPs and deletes expired limiter records', async () => {
  const results=await Promise.all(Array.from({length:12},()=>allowPublicWrite(db,secret,'192.0.2.1','register',now)));
  expect(results.filter(Boolean)).toHaveLength(10);
  const row=await db.prepare('SELECT key FROM request_limits').first<{key:string}>();
  expect(row?.key).toMatch(/^[a-f0-9]{64}$/);
  expect(await allowPublicWrite(db,secret,'192.0.2.1','register',now+600001)).toBe(true);
  await runOperations(db,now+600001);
  expect(await n('request_limits')).toBe(1);
});

it('uses one-time password reset tokens and invalidates every organizer session atomically', async () => {
  await db.prepare("INSERT INTO admin_users (id,email,password_hash,created_at) VALUES ('admin','admin@example.invalid','old',?)").bind(now).run();
  await db.prepare("INSERT INTO admin_sessions (id,admin_id,session_hash,expires_at,created_at) VALUES ('s','admin','hash',?,?)").bind(now+86400000,now).run();
  await requestPasswordReset(db,'unknown@example.invalid',secret,now);
  expect(await n('password_reset_tokens')).toBe(0);
  await requestPasswordReset(db,'admin@example.invalid',secret,now);
  const reset=(await db.prepare('SELECT id FROM password_reset_tokens').first<{id:string}>())!;
  const token=await managementToken(secret,reset.id);
  const mail=await renderPasswordReset(db,'password-reset:'+reset.id,'admin@example.invalid',secret,now);
  expect(mail?.body).toContain(token);
  expect(await renderPasswordReset(db,'password-reset:'+reset.id,'other@example.invalid',secret,now)).toBeNull();
  const results=await Promise.all([resetPassword(db,token,'new-password-for-test',now),resetPassword(db,token,'new-password-for-test',now)]);
  expect(results.filter(Boolean)).toHaveLength(1);
  expect(await n('admin_sessions')).toBe(0);
  expect(await n('password_reset_tokens')).toBe(0);
  expect(await resetPassword(db,token,'new-password-for-test',now)).toBe(false);
});

it('allows late edits before dinner but switches the private link to view-only at the start', async () => {
  const { token, registration } = await register(db, secret, await input(), now);
  const starts = registration.starts_at;
  const details = detailsInput.parse({ version: 0, dietaryNotes: '', dietaryConsent: false, comments: 'Before dinner' });
  expect((await changeRegistration(db, token, 'details', 0, details, starts - 1)).comments).toBe('Before dinner');
  await expect(changeRegistration(db, token, 'details', 1, details, starts)).rejects.toMatchObject({ code: 'closed' });
  await expect(changeRegistration(db, token, 'cancel', 1, undefined, starts)).rejects.toMatchObject({ code: 'cancellation_closed' });
  expect((await getManagedRegistration(db, token, starts))?.status).toBe('confirmed');
});

it('permanently deletes only the selected participant and their linked records', async () => {
  const value = await input();
  const person = await register(db, secret, value, now);
  await register(db, secret, await input('keep@example.invalid'), now);
  const claimed = (await claimLocalConfirmation(db, value.email, now))!;
  await finishLocalConfirmation(db, claimed.id, claimed.attempts, 'accepted', now);
  await changeRegistration(db, person.token, 'details', 0, detailsInput.parse({ version: 0, dietaryNotes: 'Test allergy', dietaryConsent: true, comments: 'Test notes' }), now);
  expect(await deleteParticipant(db, 'wrong-event', person.registration.id, 1, now)).toBe(false);
  expect(await deleteParticipant(db, 'e', person.registration.id, 0, now)).toBe(false);
  expect(await n('email_attempts')).toBe(1);
  expect(await deleteParticipant(db, 'e', person.registration.id, 1, now)).toBe(true);
  expect(await getManagedRegistration(db, person.token, now)).toBeNull();
  expect(await n('registrations')).toBe(1);
  expect(await n('registration_tokens')).toBe(1);
  expect(await n('registration_mutations')).toBe(0);
  expect(await n('email_outbox')).toBe(1);
  expect(await n('email_attempts')).toBe(0);
});

it('claims a queued confirmation once, backs off temporary failures and holds uncertain sends', async () => {
  const value = await input();
  await register(db, secret, value, now);
  expect(await claimLocalConfirmation(db, 'other@example.invalid', now)).toBeNull();
  const claims = await Promise.all([claimLocalConfirmation(db, value.email, now), claimLocalConfirmation(db, value.email, now)]);
  expect(claims.filter(Boolean)).toHaveLength(1);
  const first = claims.find(Boolean)!;
  expect(await claimLocalConfirmation(db, value.email, now + 120001)).toBeNull();
  expect(await finishLocalConfirmation(db, first.id, first.attempts, 'temporary', now)).toBe('pending');
  expect(await claimLocalConfirmation(db, value.email, now + 59999)).toBeNull();
  const second = (await claimLocalConfirmation(db, value.email, now + 60000))!;
  expect(second.attempts).toBe(2);
  expect(await finishLocalConfirmation(db, first.id, first.attempts, 'accepted', now + 60000)).toBeNull();
  expect(await finishLocalConfirmation(db, second.id, second.attempts, 'uncertain', now + 60000)).toBe('failed');
  expect(await claimLocalConfirmation(db, value.email, now + 3600000)).toBeNull();
  expect(await n('email_attempts')).toBe(2);
});

it('records acceptance and leaves cancelled registrations unsent', async () => {
  const value = await input();
  await register(db, secret, value, now);
  const cancelled = await register(db, secret, await input('cancelled@example.invalid'), now);
  await changeRegistration(db, cancelled.token, 'cancel', 0, undefined, now);
  expect(await claimLocalConfirmation(db, 'cancelled@example.invalid', now)).toBeNull();
  const item = (await claimLocalConfirmation(db, value.email, now))!;
  expect(await finishLocalConfirmation(db, item.id, item.attempts, 'accepted', now)).toBe('sent');
  expect(await claimLocalConfirmation(db, value.email, now)).toBeNull();
});

it('rejects direct submissions for gray gatherings and opens exactly at local midnight',async()=>{
  const starts=Date.parse('2026-11-23T18:00:00Z');
  const opens=Date.parse('2026-10-26T23:00:00Z');
  await db.prepare("UPDATE events SET starts_at=?,ends_at=?,registration_cutoff=? WHERE id='e'").bind(starts,starts+10800000,starts-3*86400000).run();
  // An isolated database clock lets us test a future whole-second boundary;
  // production code still always checks the real D1 clock as well as request time.
  const at=(clock:number)=>({prepare:(sql:string)=>db.prepare(sql.replaceAll("CAST(strftime('%s','now') AS INTEGER) * 1000",String(clock))),batch:(statements:D1PreparedStatement[])=>db.batch(statements)}) as D1Database;
  const value=await input();
  await expect(register(at(opens-1),secret,value,opens-1)).rejects.toMatchObject({code:'not_open'});
  expect(await n('registrations')).toBe(0);
  expect(await n('email_outbox')).toBe(0);
  // A forged request clock cannot open registration before database time.
  await expect(register(at(opens-1000),secret,value,opens)).rejects.toMatchObject({code:'closed'});
  expect(await n('registration_tokens')).toBe(0);
  const result=await register(at(opens),secret,value,opens);
  expect(result.registration.status).toBe('confirmed');
  expect(await n('registrations')).toBe(1);
});

it('atomically confirms at most 30 people and three of each volunteer role',async()=>{
  const inputs=await Promise.all(Array.from({length:40},(_,i)=>input(`person${i}@example.invalid`,i<5?'chef':i<10?'helper_chef':'guest')));
  // Fill volunteer slots while capacity is available, then race guests for the
  // remaining places. A mixed full-capacity race does not guarantee which roles win.
  const volunteers=await Promise.all(inputs.slice(0,10).map(value=>register(db,secret,value,now)));
  const guests=await Promise.all(inputs.slice(10).map(value=>register(db,secret,value,now)));
  const results=[...volunteers,...guests];
  expect(results.filter(r=>r.registration.status==='confirmed')).toHaveLength(30);
  expect(await n('registrations',"role='chef' AND status='confirmed'")).toBe(3);
  expect(await n('registrations',"role='helper_chef' AND status='confirmed'")).toBe(3);
  expect(await n('registration_tokens')).toBe(40);
  expect(await n('email_outbox',"recipient LIKE 'person%'")).toBe(40);
});

it('retries the same signed submission without duplicating rows or emails',async()=>{
  const value=await input();
  const results=await Promise.all([register(db,secret,value,now),register(db,secret,value,now)]);
  expect(results[0].token).toBe(results[1].token);
  expect(await n('registrations')).toBe(1);
  expect(await n('email_outbox')).toBe(1);
  await expect(register(db,secret,{...value,email:'another@example.invalid'},now)).rejects.toMatchObject({code:'conflict'});
});

it('normalizes email and prevents a second active registration',async()=>{
  await register(db,secret,await input('  Test@Example.INVALID  '),now);
  await expect(register(db,secret,await input('test@example.invalid'),now)).rejects.toMatchObject({code:'duplicate'});
  expect(await n('registrations')).toBe(1);
  expect(await n('registration_tokens')).toBe(1);
});

it('does not let a new signup jump an eligible waiting-list participant',async()=>{
  await db.prepare("UPDATE events SET capacity=1 WHERE id='e'").run();
  const first=await register(db,secret,await input('first@example.invalid'),now);
  await register(db,secret,await input('waiting@example.invalid'),now);
  await changeRegistration(db,first.token,'cancel',0,undefined,now);
  const newcomer=await register(db,secret,await input('new@example.invalid'),now);
  expect(newcomer.registration.status).toBe('waiting_list');
});

it('does not confirm an existing undecided place before its opening date',async()=>{
  const original=await register(db,secret,await input('legacy@example.invalid','guest',true),now);
  // Move the gathering far enough ahead that its opening day is still in the future.
  const starts = now + 42 * 86400000;
  await db.prepare("UPDATE events SET starts_at=?,ends_at=?,registration_cutoff=? WHERE id='e'").bind(starts,starts+10800000,starts-3*86400000).run();
  await expect(changeRegistration(db,original.token,'confirm',0,undefined,now)).rejects.toMatchObject({code:'not_open'});
  expect(await n('registration_mutations')).toBe(0);
});

it('enforces cutoff at the write and rejects cancelled gatherings',async()=>{
  const cutoff=now+86400000;
  await db.prepare("UPDATE events SET registration_cutoff=? WHERE id='e'").bind(cutoff).run();
  await expect(register(db,secret,await input(),cutoff)).rejects.toMatchObject({code:'closed'});
  expect(await n('email_outbox')).toBe(0);
  await db.prepare("UPDATE events SET status='cancelled' WHERE id='e'").run();
  await expect(register(db,secret,await input(),now)).rejects.toMatchObject({code:'closed'});
});

it('does not reserve seats for undecided people and rechecks capacity on confirmation',async()=>{
  await db.prepare("UPDATE events SET capacity=1 WHERE id='e'").run();
  const unsure=await register(db,secret,await input('unsure@example.invalid','guest',true),now);
  expect(unsure.registration.status).toBe('undecided');
  await register(db,secret,await input(),now);
  await expect(changeRegistration(db,unsure.token,'confirm',0,undefined,now)).rejects.toMatchObject({code:'full'});
  expect(await n('registration_mutations')).toBe(0);
  expect((await getManagedRegistration(db,unsure.token,now))!.status).toBe('undecided');
});

it('confirms undecided before cutoff, but never at or after it',async()=>{
  const unsure=await register(db,secret,await input('unsure@example.invalid','guest',true),now);
  const cutoff=now+86400000;
  await db.prepare("UPDATE events SET registration_cutoff=? WHERE id='e'").bind(cutoff).run();
  await expect(changeRegistration(db,unsure.token,'confirm',0,undefined,cutoff)).rejects.toMatchObject({code:'closed'});
  expect((await changeRegistration(db,unsure.token,'confirm',0,undefined,cutoff-1)).status).toBe('confirmed');
});

it('cancels without deleting history and permits a new signup with the same email',async()=>{
  const original=await register(db,secret,await input(),now);
  expect((await changeRegistration(db,original.token,'cancel',0,undefined,now)).status).toBe('cancelled');
  const replacement=await register(db,secret,await input(),now);
  expect(replacement.registration.status).toBe('confirmed');
  expect(await n('registrations')).toBe(2);
});

it('allows only one racing edit and records no losing email intent',async()=>{
  const original=await register(db,secret,await input(),now);
  const results=await Promise.allSettled(['first','second'].map(comments=>changeRegistration(db,original.token,'details',0,detailsInput.parse({version:0,dietaryNotes:'',dietaryConsent:false,comments}),now)));
  expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
  expect(await n('registration_mutations')).toBe(1);
  expect(await n('email_outbox',"template='registration_details'")).toBe(1);
});

it('requires consent and queues late dietary alerts without copying dietary text',async()=>{
  await db.prepare("UPDATE settings SET organizer_email='organizer@example.invalid' WHERE id=1").run();
  expect(registrationInput.safeParse({...await input(),dietaryNotes:'Test dietary note',dietaryConsent:false}).success).toBe(false);
  const original=await register(db,secret,await input(),now);
  await db.prepare("UPDATE events SET registration_cutoff=? WHERE id='e'").bind(now).run();
  await changeRegistration(db,original.token,'details',0,detailsInput.parse({version:0,dietaryNotes:'Test dietary note',dietaryConsent:true,comments:''}),now);
  const outbox=await db.prepare('SELECT * FROM email_outbox').all();
  expect(JSON.stringify(outbox)).not.toContain('Test dietary note');
  expect(await n('email_outbox',"template='late_dietary_change'")).toBe(1);
});

it('stores only token hashes and expires access exactly at dinner end',async()=>{
  const original=await register(db,secret,await input(),now);
  const stored=await db.prepare('SELECT token_hash,expires_at FROM registration_tokens').first<{token_hash:string;expires_at:number}>();
  expect(stored!.token_hash).toBe(await hashToken(original.token));
  expect(stored!.token_hash).not.toBe(original.token);
  expect(await getManagedRegistration(db,original.token,stored!.expires_at)).toBeNull();
  await db.prepare('UPDATE registration_tokens SET revoked_at=?').bind(now).run();
  expect(await getManagedRegistration(db,original.token,now)).toBeNull();
});

it('separates submission and management credentials and rejects tampering',async()=>{
  const token=await createSubmissionToken(secret);
  const id=await verifySubmissionToken(secret,token);
  expect(id).toBeTruthy();
  expect(await verifySubmissionToken(secret,await managementToken(secret,id!))).toBeNull();
  expect(await verifySubmissionToken(secret,token.slice(0,-1)+(token.endsWith('0')?'1':'0'))).toBeNull();
});

it('rolls back signup and token creation when email intent persistence fails',async()=>{
  await db.prepare("CREATE TRIGGER fail_outbox BEFORE INSERT ON email_outbox BEGIN SELECT RAISE(ABORT,'injected_failure'); END").run();
  await expect(register(db,secret,await input(),now)).rejects.toThrow();
  expect(await n('registrations')).toBe(0);
  expect(await n('registration_tokens')).toBe(0);
});

it('rechecks token revocation inside the mutation transaction',async()=>{
  const original=await register(db,secret,await input(),now);
  const wrapped={prepare:db.prepare.bind(db),batch:async(statements:D1PreparedStatement[])=>{
    await db.prepare('UPDATE registration_tokens SET revoked_at=?').bind(now).run();
    return db.batch(statements);
  }} as unknown as D1Database;
  await expect(changeRegistration(wrapped,original.token,'cancel',0,undefined,now)).rejects.toMatchObject({code:'conflict'});
  expect(await n('registrations',"status='confirmed'")).toBe(1);
  expect(await n('registration_mutations')).toBe(0);
  expect(await n('email_outbox')).toBe(1);
});

it('reserves whole groups atomically, including a chef plus paying guests, and rejects changed retries',async()=>{
  await db.prepare("UPDATE events SET capacity=10 WHERE id='e'").run();
  const values=await Promise.all(Array.from({length:5},async(_,i)=>({...await input(`group${i}@example.invalid`,i===0?'chef':'guest'),extraGuests:2})));
  const results=await Promise.all(values.map(value=>register(db,secret,value,now)));
  expect(results.filter(r=>r.registration.status==='confirmed')).toHaveLength(3);
  expect(await db.prepare("SELECT COALESCE(sum(seats),0) AS seats FROM confirmed_participants WHERE event_id='e'").first('seats')).toBe(9);
  expect(results.every(r=>r.registration.extra_guests===2)).toBe(true);
  const repeated=await register(db,secret,values[0],now);expect(repeated.registration.id).toBe(results[0].registration.id);
  await expect(register(db,secret,{...values[0],extraGuests:3},now)).rejects.toMatchObject({code:'conflict'});
  await expect(db.prepare("UPDATE events SET capacity=8 WHERE id='e'").run()).rejects.toThrow();
});


it('rejects Main Chef on public signup while keeping guest and helper available', async () => {
  const guest = {...await input(),dietaryNotes:'',comments:''};
  expect(registrationInput.safeParse({...guest,role:'chef'}).success).toBe(false);
  expect(registrationInput.safeParse({...guest,role:'helper_chef'}).success).toBe(true);
});

it('queues one organizer alert per signup with reply details and notes but no dietary data or private token', async () => {
  await db.prepare("UPDATE settings SET organizer_email='organizer@example.invalid' WHERE id=1").run();
  const value={...await input(),comments:'Can I bring a board game? <script>',dietaryNotes:'Private dietary detail',dietaryConsent:true};
  const [person] = await Promise.all([register(db,secret,value,now),register(db,secret,value,now)]);
  await register(db,secret,value,now);
  expect(await n('email_outbox',"template='organizer_signup'")).toBe(1);
  expect(await n('email_outbox',"template='volunteer_signup'")).toBe(0);
  await db.prepare("UPDATE email_outbox SET status='sent' WHERE template!='organizer_signup'").run();
  const claim=(await claimNotification(db,now))!;
  const mail=(await renderClaimedNotification(db,claim,secret,now))!;
  expect(mail.body).toContain(value.email);
  expect(mail.replyTo).toBe(value.email);
  expect(mail.body).toContain(value.comments);
  expect(mail.html).toContain('&lt;script&gt;');
  expect(mail.body).not.toContain('Private dietary detail');
  expect(mail.body).not.toContain(person.token);
  expect(mail.body).toContain('/admin/events');
  expect(JSON.stringify(await db.prepare('SELECT * FROM email_outbox').all())).not.toContain(value.comments);
  await deleteParticipant(db,'e',person.registration.id,0,now);
  expect(await n('email_outbox')).toBe(0);
});

it('includes the private community invitation in guest confirmation as a labelled HTML link', async () => {
  await register(db,secret,await input(),now);
  const claim=(await claimNotification(db,now))!;
  const invite='https://chat.whatsapp.com/synthetic-test-only';
  const mail=(await renderClaimedNotification(db,claim,secret,now,invite))!;
  expect(mail.body).toContain(invite);
  expect(mail.html).toContain('href="'+invite+'"');
  expect(mail.html.replace(/<[^>]*>/g,'')).not.toContain(invite);
  expect(mail.body).toContain('vrijwillig');
});


it('alerts organizers once for guest cancellations from every active state and keeps contact notes private', async () => {
  await db.prepare("UPDATE settings SET organizer_email='organizer@example.invalid' WHERE id=1").run();
  for(const status of ['confirmed','waiting_list','undecided']) {
    const value={...await input(status+'@example.invalid','guest',status==='undecided'),comments:'A general question',dietaryNotes:'Private allergy',dietaryConsent:true};
    const person=await register(db,secret,value,now);
    if(status==='waiting_list') await db.prepare("UPDATE registrations SET status='waiting_list' WHERE id=?").bind(person.registration.id).run();
    const cancellations=await Promise.allSettled([changeRegistration(db,person.token,'cancel',0,undefined,now+1),changeRegistration(db,person.token,'cancel',0,undefined,now+1)]);
    expect(cancellations.filter(result=>result.status==='fulfilled')).toHaveLength(1);
    await changeRegistration(db,person.token,'cancel',1,undefined,now+2);
    expect(await n('email_outbox',"template='organizer_cancellation' AND registration_id='"+person.registration.id+"'")).toBe(1);
    await db.prepare("UPDATE email_outbox SET status='sent' WHERE template!='organizer_cancellation'").run();
    const claim=(await claimNotification(db,now+3))!;
    expect(claim.template).toBe('organizer_cancellation');
    const mail=(await renderClaimedNotification(db,claim,secret,now+3))!;
    expect(mail.body).toContain(value.email);
    expect(mail.body).toContain('A general question');
    expect(mail.body).not.toContain('Private allergy');
    expect(mail.body).not.toContain(person.token);
    expect(mail.replyTo).toBe(value.email);
    await finishNotification(db,claim,'accepted',now+4);
    await deleteParticipant(db,'e',person.registration.id,1,now+5);
    expect(await n('email_outbox',"registration_id='"+person.registration.id+"'")).toBe(0);
  }
});

it('also notifies organizers when an admin cancels a guest registration', async () => {
  await db.prepare("UPDATE settings SET organizer_email='organizer@example.invalid' WHERE id=1").run();
  await db.prepare("INSERT INTO admin_users (id,email,password_hash,created_at) VALUES ('admin','admin@example.invalid','synthetic',?)").bind(now).run();
  const person=await register(db,secret,await input(),now);
  await cancelRegistration(db,'admin',person.registration.id,0,now+1);
  expect(await n('email_outbox',"template='organizer_cancellation'")).toBe(1);
  await expect(cancelRegistration(db,'admin',person.registration.id,0,now+2)).rejects.toThrow();
  expect(await n('email_outbox',"template='organizer_cancellation'")).toBe(1);
});

it('accepts an omitted or blank first name while keeping email mandatory',async()=>{
  const sample={...await input(),dietaryNotes:"",comments:""};
  expect(registrationInput.parse({...sample,fullName:undefined}).fullName).toBe('');
  expect(registrationInput.parse({...sample,fullName:'   '}).fullName).toBe('');
  expect(registrationInput.safeParse({...sample,fullName:'',email:''}).success).toBe(false);
  expect(registrationInput.safeParse({...sample,fullName:'x'.repeat(161)}).success).toBe(false);
});

it('requires a first name and no extra guests for public helper signup',async()=>{
  const sample={...await input(),dietaryNotes:'',comments:'',role:'helper_chef'};
  expect(registrationInput.safeParse({...sample,fullName:' '}).success).toBe(false);
  expect(registrationInput.safeParse({...sample,extraGuests:1}).success).toBe(false);
  expect(registrationInput.safeParse({...sample,fullName:'Test',extraGuests:0}).success).toBe(true);
});
