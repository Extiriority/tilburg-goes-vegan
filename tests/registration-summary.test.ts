import { readFileSync, readdirSync } from 'node:fs';
import { Miniflare } from 'miniflare';
import { beforeEach, afterEach, expect, it } from 'vitest';
import { queueRegistrationSummaries } from '../src/lib/server/email/registration-summary';
import { claimNotification, renderClaimedNotification } from '../src/lib/server/email/production-outbox';
import { runOperations } from '../src/lib/server/operations';
import { cleanupPrivacy } from '../src/lib/server/privacy/cleanup';

let mf:Miniflare, db:D1Database;
const cutoff=Date.parse('2026-12-05T15:00:00Z'), starts=Date.parse('2026-12-07T18:00:00Z'), ends=starts+10800000;
const at=(now:number)=>({prepare:(sql:string)=>db.prepare(sql.replaceAll("CAST(strftime('%s','now') AS INTEGER)*1000",String(now))),batch:db.batch.bind(db)}) as D1Database;
const notes=(ids:string[],preparation='')=>'TGV_DIETARY_V1:'+JSON.stringify({allergens:ids,other:'',preparation});

beforeEach(async()=>{
  mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("test")}}',compatibilityDate:'2025-10-11',d1Databases:['DB']});
  db=await mf.getD1Database('DB') as unknown as D1Database;
  for(const file of readdirSync('drizzle').filter(file=>file.endsWith('.sql')).sort())
    await db.batch(readFileSync(`drizzle/${file}`,'utf8').split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean).map(s=>db.prepare(s)));
  await db.prepare("UPDATE settings SET organizer_email='organizer@example.invalid',additional_recipients=NULL WHERE id=1").run();
  await db.prepare("INSERT INTO events (id,occurrence_key,slug,starts_at,ends_at,venue_id,capacity,registration_cutoff,meal_allocation,created_at) VALUES ('e','summary','summary',?,?,'tgv-v39',30,?,8,0)").bind(starts,ends,cutoff).run();
  for(const [id,role,status,extra,dietary] of [
    ['guest','guest','confirmed',2,notes(['soy'],'Use clean pan')],
    ['chef','chef','confirmed',1,notes(['soy'],'Use clean pan')],
    ['helper','helper_chef','confirmed',0,notes(['gluten'])],
    ['waiting','guest','waiting_list',1,notes(['peanuts'])],
    ['undecided','guest','undecided',0,null],
    ['cancelled','guest','cancelled',0,notes(['nuts'])],
  ]) await db.prepare(`INSERT INTO registrations (id,event_id,email_normalized,full_name,role,status,language,extra_guests,dietary_notes,dietary_consent_at,comments,created_at,updated_at)
    VALUES (?,'e',?,?,?,?,'nl',?,?,1,'Private general comments',0,0)`).bind(id,id+'@example.invalid',id+' participant <test>',role,status,extra,dietary).run();
  await db.prepare("INSERT INTO walk_in_guests (id,event_id,full_name,status,role,extra_guests,created_at,updated_at) VALUES ('walk-in:test','e','Organizer guest <test>','confirmed','guest',1,0,0)").run();
  await db.prepare("INSERT INTO gathering_dietary (event_id,notes,version,updated_at) VALUES ('e',?,1,0)").bind(notes(['coconut'],'<b>Separate tools</b>')).run();
});
afterEach(async()=>{await mf?.dispose();});

it('queues at the cutoff once per organizer under concurrent runs, without copying dietary text',async()=>{
  await db.prepare(`UPDATE settings SET additional_recipients='["organizer@example.invalid","second@example.invalid"]' WHERE id=1`).run();
  expect(await queueRegistrationSummaries(at(cutoff-1),cutoff-1)).toEqual({queued:0});
  const runs=await Promise.all([queueRegistrationSummaries(at(cutoff),cutoff),queueRegistrationSummaries(at(cutoff),cutoff)]);
  expect(runs.reduce((n,r)=>n+r.queued,0)).toBe(2);
  expect(await queueRegistrationSummaries(at(cutoff+1),cutoff+1)).toEqual({queued:0});
  const rows=(await db.prepare('SELECT * FROM email_outbox').all()).results;
  expect(rows).toHaveLength(2);
  for(const row of rows){expect(row.registration_id).toBeNull();expect(row.purge_at).toBe(ends+86400000);}
  expect(JSON.stringify(rows)).not.toContain('Separate tools');
  expect(JSON.stringify(rows)).not.toContain('guest participant');
});

it('renders confirmed names and group roles separately from deduplicated dietary reports',async()=>{
  await queueRegistrationSummaries(at(cutoff),cutoff);
  const claim=(await claimNotification(at(cutoff),cutoff))!;
  const mail=(await renderClaimedNotification(at(cutoff),claim,'unused-secret',cutoff))!;
  expect(mail.body).toContain(': 8 / 30');
  expect(mail.body).toContain('Gasten: 6 · Hulpkoks: 1 · Hoofdchefs: 1');
  expect(mail.body).toContain('Maaltijden gereserveerd bij sluiting: 8');
  expect(mail.body).toContain('Personen op de wachtlijst: 2');
  expect(mail.body).toContain('Soja');expect(mail.body).toContain('Glutenbevattende granen');expect(mail.body).toContain('Kokos');
  expect(mail.body.match(/Use clean pan/g)).toHaveLength(1);
  expect(mail.body).not.toContain('Pinda');expect(mail.body).not.toContain('Noten');
  expect(mail.html).toContain('&lt;b&gt;Separate tools&lt;/b&gt;');
  expect(mail.body).toContain('guest participant <test> — Gast (+2 extra gasten)');
  expect(mail.body).toContain('chef participant <test> — Hoofdchef (+1 extra gasten)');
  expect(mail.body).toContain('Organizer guest <test> — Gast (+1 extra gasten)');
  expect(mail.html).toContain('guest participant &lt;test&gt;');
  for(const name of ['waiting participant','undecided participant','cancelled participant','Private general comments','guest@example.invalid']) expect(mail.body).not.toContain(name);
  const roster=mail.body.split('Bevestigde deelnemers (')[1].split('Dieetwensen en allergieën')[0];
  expect(roster).not.toContain('Use clean pan');
  const english=(await renderClaimedNotification(at(cutoff),{...claim,locale:'en'},'unused-secret',cutoff))!;
  expect(english.body).toContain('chef participant <test> — Main Chef (+1 extra guests)');
  expect(mail.body).not.toContain('/registration/manage/');
  expect(mail.html).toContain('href="https://www.tilburggoesvegan.nl/admin/events?event=e"');
  expect(mail.body).toContain('Verwijder deze e-mail');
});

it('rechecks cancellation, recipient access, current counts and the sending deadline',async()=>{
  await queueRegistrationSummaries(at(cutoff),cutoff);
  const claim=(await claimNotification(at(cutoff),cutoff))!;
  await db.prepare("UPDATE registrations SET status='cancelled' WHERE id='guest'").run();
  const updated=(await renderClaimedNotification(at(cutoff),claim,'unused',cutoff))!;
  expect(updated.body).toContain(': 5 / 30');
  expect(updated.body).not.toContain('guest participant <test>');
  await db.prepare("DELETE FROM registrations WHERE id='chef'").run();
  expect((await renderClaimedNotification(at(cutoff),claim,'unused',cutoff))?.body).not.toContain('chef participant <test>');
  await db.prepare("UPDATE settings SET organizer_email='different@example.invalid' WHERE id=1").run();
  expect(await renderClaimedNotification(at(cutoff),claim,'unused',cutoff)).toBeNull();
  await db.prepare("UPDATE settings SET organizer_email='organizer@example.invalid' WHERE id=1").run();
  expect(await renderClaimedNotification(at(starts),claim,'unused',starts)).toBeNull();
  expect(await renderClaimedNotification(at(starts),claim,'unused',cutoff)).toBeNull();
  await db.prepare("UPDATE events SET status='cancelled' WHERE id='e'").run();
  expect(await renderClaimedNotification(at(cutoff),claim,'unused',cutoff)).toBeNull();
});

it('catches up before dinner, checks both clocks and ignores cancelled or unclosed dinners',async()=>{
  expect(await queueRegistrationSummaries(at(cutoff-1),cutoff)).toEqual({queued:0});
  expect(await queueRegistrationSummaries(at(starts),cutoff)).toEqual({queued:0});
  expect(await queueRegistrationSummaries(at(starts),starts)).toEqual({queued:0});
  await db.prepare("UPDATE events SET meal_allocation=NULL WHERE id='e'").run();
  expect(await queueRegistrationSummaries(at(cutoff),cutoff)).toEqual({queued:0});
  await db.prepare("UPDATE events SET meal_allocation=8,status='cancelled' WHERE id='e'").run();
  expect(await queueRegistrationSummaries(at(cutoff),cutoff)).toEqual({queued:0});
  await db.prepare("UPDATE events SET status='scheduled' WHERE id='e'").run();
  expect(await queueRegistrationSummaries(at(cutoff+60000),cutoff+60000)).toEqual({queued:1});
});

it('retries failed queue inserts and purges the summary intent at the dietary deadline',async()=>{
  await db.prepare("CREATE TRIGGER fail_summary BEFORE INSERT ON email_outbox BEGIN SELECT RAISE(ABORT,'synthetic'); END").run();
  await expect(queueRegistrationSummaries(at(cutoff),cutoff)).rejects.toThrow();
  await db.prepare('DROP TRIGGER fail_summary').run();
  expect(await queueRegistrationSummaries(at(cutoff),cutoff)).toEqual({queued:1});
  await cleanupPrivacy(db,ends+86400000-1);
  expect(await db.prepare("SELECT count(*) AS n FROM email_outbox WHERE template='registration_summary'").first('n')).toBe(1);
  await cleanupPrivacy(db,ends+86400000);
  expect(await db.prepare("SELECT count(*) AS n FROM email_outbox WHERE template='registration_summary'").first('n')).toBe(0);
  expect(await queueRegistrationSummaries(at(ends+86400000),ends+86400000)).toEqual({queued:0});
});


it('runs the closing summary after undecided cutoff processing in the operations pipeline',async()=>{
  await runOperations(at(cutoff),cutoff);
  expect(await db.prepare("SELECT status FROM registrations WHERE id='undecided'").first('status')).toBe('cancelled');
  expect(await db.prepare("SELECT count(*) AS n FROM email_outbox WHERE template='registration_summary' AND event_id='e'").first('n')).toBe(1);
  await db.prepare("UPDATE email_outbox SET status='sent' WHERE template!='registration_summary' OR event_id!='e'").run();
  const claim=(await claimNotification(at(cutoff),cutoff))!;
  const mail=(await renderClaimedNotification(at(cutoff),claim,'unused',cutoff))!;
  expect(mail.body).toContain('Herinneringsverzoeken zonder bevestigde plek: 1');
  expect(mail.body).toContain('Geannuleerde aanmeldingen: 2');
});
