import {readFileSync,readdirSync} from 'node:fs';
import {Miniflare} from 'miniflare';
import {beforeAll,beforeEach,afterAll,it,expect} from 'vitest';
import {initializePayment,approvePaymentMatches,paymentBookings,approvalInput} from '../src/lib/server/payments/ledger';
import {cleanupPrivacy} from '../src/lib/server/privacy/cleanup';
import {localInstant} from '../src/lib/server/events/schedule';

let mf:Miniflare,db:D1Database,timed:D1Database,clock:number;
const cutoff=Date.parse('2027-01-02T15:00:00Z'), starts=Date.parse('2027-01-04T18:00:00Z');
beforeAll(async()=>{
  mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',compatibilityDate:'2025-10-11',d1Databases:['DB']});db=await mf.getD1Database('DB') as unknown as D1Database;
  for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())for(const sql of readFileSync('drizzle/'+file,'utf8').split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean))await db.prepare(sql).run();
  await db.prepare("INSERT INTO admin_users (id,email,password_hash,created_at) VALUES ('admin','synthetic@example.invalid','test',0)").run();
  timed={prepare:(sql:string)=>db.prepare(sql.replaceAll("CAST(strftime('%s','now') AS INTEGER)*1000",String(clock))),batch:(statements:D1PreparedStatement[])=>db.batch(statements)} as D1Database;
});
beforeEach(async()=>{
  await db.prepare('DELETE FROM audit_events').run();await db.prepare('DELETE FROM registrations').run();await db.prepare("DELETE FROM privacy_cleanup_runs").run();await db.prepare('DELETE FROM events').run();
  clock=cutoff+1800000;
  for(const id of ['e','other'])await db.prepare("INSERT INTO events(id,occurrence_key,slug,starts_at,ends_at,venue_id,capacity,registration_cutoff,created_at)VALUES(?,?,?,?,?,'tgv-v39',30,?,0)").bind(id,id,id,starts,starts+10800000,cutoff).run();
});
afterAll(async()=>{await mf?.dispose();});
async function person(id='a',role='guest',extra=0){await db.prepare("INSERT INTO registrations(id,event_id,email_normalized,full_name,role,status,language,extra_guests,created_at,updated_at)VALUES(?,'e',?,'Synthetic guest',?,'confirmed','nl',?,0,0)").bind(id,id+'@example.invalid',role,extra).run();return initializePayment(timed,id,clock);}
const approve=(reference:string,expectedCents=700,version=0)=>({eventId:'e',bankChecked:true as const,matches:[{reference,expectedCents,version}]});

it('snapshots group amounts, makes retries stable and retries reference collisions',async()=>{
  const a=await person('a','guest',2);expect(a.expectedCents).toBe(2100);expect(a.reference).toMatch(/^TGV-[A-Z0-9]{16}$/);
  expect(await initializePayment(timed,'a',clock)).toEqual(a);
  await db.prepare("INSERT INTO registrations(id,event_id,email_normalized,full_name,role,status,language,created_at,updated_at)VALUES('b','e','b@example.invalid','Synthetic helper','helper_chef','confirmed','nl',0,0)").run();
  let attempts=0;const b=await initializePayment(timed,'b',clock,()=>++attempts===1?a.reference:'TGV-0000000000000001');expect(attempts).toBe(2);expect(b.reference).not.toBe(a.reference);
  const exempt=await person('chef','chef');expect(exempt.state).toBe('exempt');expect(exempt.expectedCents).toBe(0);
  expect((await person('chef-group','chef',2)).expectedCents).toBe(1400);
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

it('checks Saturday 16:30 on both clocks in summer and winter',async()=>{
  const p=await person();
  for(const day of [Date.UTC(2027,0,2),Date.UTC(2027,6,3)]) {
    const boundary=localInstant(day,16)+1800000;
    await db.prepare("UPDATE events SET registration_cutoff=?,starts_at=?,ends_at=? WHERE id='e'").bind(boundary-1800000,boundary+86400000,boundary+97200000).run();
    clock=boundary-1;await expect(approvePaymentMatches(timed,'admin',approve(p.reference),boundary)).rejects.toMatchObject({code:'not_open'});
    clock=boundary;await expect(approvePaymentMatches(timed,'admin',approve(p.reference),boundary-1)).rejects.toMatchObject({code:'not_open'});
  }
  expect((await paymentBookings(timed,clock))[0].state).toBe('pending');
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
