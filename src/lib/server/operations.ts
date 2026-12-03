import { cleanupPrivacy } from './privacy/cleanup.ts';
import { expireUndecided } from './events/undecided.ts';
import { processWaitingLists } from './events/waiting-list.ts';
import { queueDueReminders } from './events/reminders.ts';
import { queueRegistrationSummaries } from './email/registration-summary.ts';
import { maintainUpcomingEvents } from './events/repository.ts';

/** Durable, repeatable services; never log participant details or message bodies. */
export async function runOperations(db: D1Database, now = Date.now()) {
  const cleanup = await cleanupPrivacy(db, now);
  const schedule = await maintainUpcomingEvents(db, now);
  const undecided = await expireUndecided(db, now);
  const waitingList = await processWaitingLists(db, now);
  const reminders = await queueDueReminders(db, now);
  const registrationSummaries = await queueRegistrationSummaries(db, now);
  await db.batch([
    db.prepare('DELETE FROM admin_sessions WHERE expires_at<=?').bind(now),
    db.prepare('DELETE FROM password_reset_tokens WHERE expires_at<=? OR used_at IS NOT NULL').bind(now),
    db.prepare('DELETE FROM request_limits WHERE expires_at<=?').bind(now),
  ]);
  return { cleanup, schedule, undecided, waitingList, reminders, registrationSummaries };
}
