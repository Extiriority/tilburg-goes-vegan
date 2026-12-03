import { parseDietary, allergens } from '../dietary.ts';

export async function getDietarySummary(db: D1Database, eventId: string, now = Date.now()) {
  const manual = await db.prepare(`SELECT d.notes,d.version FROM gathering_dietary d JOIN events e ON e.id=d.event_id
    WHERE d.event_id=? AND e.ends_at+86400000>?`).bind(eventId,now).first<{notes:string|null;version:number}>();
  const rows = await db.prepare(`SELECT r.dietary_notes AS notes FROM registrations r JOIN events e ON e.id=r.event_id
    WHERE r.event_id=? AND r.status='confirmed' AND r.anonymized_at IS NULL AND e.ends_at+86400000>? AND r.dietary_notes IS NOT NULL`)
    .bind(eventId,now).all<{notes:string}>();
  const parsed = [...rows.results.map(row => parseDietary(row.notes)), parseDietary(manual?.notes ?? null)];
  return { manualNotes: manual?.notes ?? null, version: manual?.version ?? 0,
    allergens: allergens.filter(item => parsed.some(value => value.allergens.includes(item.id))).map(item => item.id),
    notes: [...new Set(parsed.flatMap(value => [value.other,value.preparation,value.legacy]).filter(Boolean))].sort() };
}
