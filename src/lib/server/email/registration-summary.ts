import { getDietarySummary } from '../dietary-summary.ts';
import { allergens } from '../../dietary.ts';
import { TIMEZONE } from '../events/schedule.ts';

const SQL_NOW = "CAST(strftime('%s','now') AS INTEGER)*1000";

/** One intent per dinner/organizer, after cutoff processing and before dinner. */
export async function queueRegistrationSummaries(db: D1Database, now = Date.now()) {
  if (!Number.isSafeInteger(now) || now < 0) throw new Error('Invalid operation time');
  const result = await db.prepare(`INSERT INTO email_outbox
    (id,idempotency_key,event_id,recipient,template,locale,status,next_attempt_at,purge_at,created_at)
    SELECT 'registration-summary:'||e.id||':'||recipient,'registration-summary:'||e.id||':'||recipient,
      e.id,recipient,'registration_summary','nl','pending',?,e.ends_at+86400000,?
    FROM events e CROSS JOIN (
      SELECT organizer_email AS recipient FROM settings WHERE id=1 AND organizer_email IS NOT NULL
      UNION SELECT value FROM settings,json_each(COALESCE(additional_recipients,'[]')) WHERE settings.id=1
    ) recipients WHERE e.status='scheduled' AND e.meal_allocation IS NOT NULL
      AND e.payment_pilot=0 AND e.registration_cutoff<=MIN(?,${SQL_NOW}) AND e.starts_at>MAX(?,${SQL_NOW})
    ON CONFLICT(idempotency_key) DO NOTHING`).bind(now, now, now, now).run();
  return { queued: result.meta.changes };
}

const escape = (value: string) => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]!);

export async function renderRegistrationSummary(db: D1Database, claim: {
  id: string; attempts: number; locale: 'nl' | 'en'; recipient: string;
}, now: number) {
  const event = await db.prepare(`SELECT e.id,e.starts_at,e.ends_at,e.capacity,e.meal_allocation,v.name AS venue,v.address
    FROM email_outbox o JOIN events e ON e.id=o.event_id JOIN venues v ON v.id=e.venue_id
    WHERE o.id=? AND o.attempts=? AND o.status='sending' AND o.template='registration_summary'
      AND o.recipient=? AND o.purge_at>MAX(?,${SQL_NOW}) AND e.status='scheduled'
      AND e.registration_cutoff<=MIN(?,${SQL_NOW}) AND e.starts_at>MAX(?,${SQL_NOW})
      AND o.recipient IN (SELECT organizer_email FROM settings WHERE id=1
        UNION SELECT value FROM settings,json_each(COALESCE(additional_recipients,'[]')) WHERE settings.id=1)`)
    .bind(claim.id, claim.attempts, claim.recipient, now, now, now).first<{
      id:string; starts_at:number; ends_at:number; capacity:number; meal_allocation:number; venue:string; address:string;
    }>();
  if (!event) return null;
  const [confirmed, registrations, dietary, participants] = await Promise.all([
    db.prepare(`SELECT COALESCE(sum(seats),0) AS people,
      COALESCE(sum(CASE WHEN role='chef' THEN 1 ELSE 0 END),0) AS chefs,
      COALESCE(sum(CASE WHEN role='helper_chef' THEN 1 ELSE 0 END),0) AS helpers
      FROM confirmed_participants WHERE event_id=? AND status='confirmed'`).bind(event.id)
      .first<{people:number;chefs:number;helpers:number}>(),
    db.prepare(`SELECT count(*) AS bookings,
      COALESCE(sum(CASE WHEN status='waiting_list' THEN 1+extra_guests ELSE 0 END),0) AS waiting,
      COALESCE(sum(CASE WHEN status='undecided' OR (status='cancelled' AND previous_status='undecided') THEN 1 ELSE 0 END),0) AS undecided,
      COALESCE(sum(CASE WHEN status='cancelled' THEN 1 ELSE 0 END),0) AS cancelled
      FROM registrations WHERE event_id=? AND anonymized_at IS NULL`).bind(event.id)
      .first<{bookings:number;waiting:number;undecided:number;cancelled:number}>(),
    getDietarySummary(db, event.id, now),
    db.prepare(`SELECT full_name,role,extra_guests FROM (
      SELECT id,full_name,role,extra_guests,'website' AS source FROM registrations
        WHERE event_id=? AND status='confirmed' AND anonymized_at IS NULL
      UNION ALL SELECT id,full_name,role,extra_guests,'organizer' AS source FROM walk_in_guests
        WHERE event_id=? AND status='confirmed'
      ) ORDER BY full_name COLLATE NOCASE,source,id`).bind(event.id,event.id)
      .all<{full_name:string;role:string;extra_guests:number}>(),
  ]);
  if (!confirmed || !registrations) return null;
  const nl = claim.locale === 'nl';
  const format = (time:number) => new Intl.DateTimeFormat(nl ? 'nl-NL' : 'en-GB', {
    timeZone:TIMEZONE,dateStyle:'full',timeStyle:'short',hourCycle:'h23',
  }).format(time);
  const roleLabels:Record<string,string> = nl ? {guest:'Gast',helper_chef:'Hulpchef',chef:'Hoofdchef'} : {guest:'Guest',helper_chef:'Helper chef',chef:'Main Chef'};
  const names = participants.results.map(person => (person.full_name || (nl?'Naam niet opgegeven':'Name not provided')) + ' — ' + roleLabels[person.role] + (person.extra_guests ? (nl ? ` (+${person.extra_guests} extra gasten)` : ` (+${person.extra_guests} extra guests)`) : '')).join('\n');
  const heading = nl ? 'Aanmelding gesloten — overzicht voor de koks' : 'Registration closed — planning summary';
  const lines = [format(event.starts_at), `${event.venue} · ${event.address}`,
    `${nl ? 'Bevestigde personen, inclusief extra gasten en door organisatoren toegevoegde gasten' : 'Confirmed people, including extra guests and organizer additions'}: ${confirmed.people} / ${event.capacity}`,
    `${nl ? 'Gasten' : 'Guests'}: ${confirmed.people-confirmed.chefs-confirmed.helpers} · ${nl ? 'Hulpkoks' : 'Helper chefs'}: ${confirmed.helpers} · ${nl ? 'Hoofdchefs' : 'Main Chefs'}: ${confirmed.chefs}`,
    `${nl ? 'Maaltijden gereserveerd bij sluiting' : 'Meals reserved at closing'}: ${event.meal_allocation}`,
    `${nl ? 'Website-aanmeldingen (inclusief geannuleerde aanmeldingen)' : 'Website bookings (including cancelled bookings)'}: ${registrations.bookings}`,
    `${nl ? 'Personen op de wachtlijst' : 'People on the waiting list'}: ${registrations.waiting} · ${nl ? 'Herinneringsverzoeken zonder bevestigde plek' : 'Reminder-only requests without a confirmed place'}: ${registrations.undecided} · ${nl ? 'Geannuleerde aanmeldingen' : 'Cancelled bookings'}: ${registrations.cancelled}`,
    nl ? 'Bevestigde deelnemers (extra gasten staan bij de hoofdaanmelder):' : 'Confirmed participants (extra guests are listed with the lead registrant):',
    names || (nl ? 'Geen bevestigde deelnemers.' : 'No confirmed participants.'),
    nl ? 'Dieetwensen en allergieën voor bevestigde deelnemers, inclusief aanvullende meldingen:' : 'Dietary requirements for confirmed participants, including additional organizer reports:',
    ...allergens.filter(item=>dietary.allergens.includes(item.id)).map(item=>item[claim.locale]),
    ...dietary.notes,
  ];
  if (!dietary.allergens.length && !dietary.notes.length) lines.push(nl ? 'Geen dieetwensen of allergieën gemeld.' : 'No dietary requirements or allergies reported.');
  const url = `https://www.tilburggoesvegan.nl/admin/events?event=${encodeURIComponent(event.id)}`;
  const label = nl ? 'Bekijk het actuele overzicht in het beheerpaneel' : 'View the latest overview in the organizer panel';
  lines.push(nl ? `Stand van zaken bij verzending: ${format(now)}. Aantallen en dieetwensen kunnen nog wijzigen.` : `Current at sending: ${format(now)}. Counts and dietary requirements may still change.`,
    nl ? `Verwijder deze e-mail met dieetgegevens uiterlijk ${format(event.ends_at+86400000)}.` : `Delete this email containing dietary information no later than ${format(event.ends_at+86400000)}.`);
  return {
    subject: `${heading} — Tilburg Goes Vegan`,
    body: [heading,...lines,`${label}: ${url}`].join('\n\n'),
    html: `<!doctype html><html lang="${claim.locale}"><body style="margin:0;padding:24px;background:#fdfbf4;color:#23261c;font-family:Arial,sans-serif"><div style="max-width:560px;margin:auto;background:white;border:1px solid #ddd8c8;border-radius:16px;padding:24px;line-height:1.55"><p style="color:#33563a;font-weight:bold">TILBURG GOES VEGAN 🌱</p><h1 style="color:#33563a;font-size:26px">${heading}</h1>${lines.map(line=>`<p>${escape(line).replaceAll('\n','<br>')}</p>`).join('')}<p><a href="${escape(url)}" style="color:#33563a;text-decoration:underline;font-weight:bold">${label}</a></p></div></body></html>`,
    replyTo: undefined as string | undefined,
  };
}
