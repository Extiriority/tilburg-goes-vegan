import { TIMEZONE } from '../events/schedule.ts';
import { chefConfirmationCopy } from './chef-copy.ts';
import { registrationCopy } from '../../registration-copy.ts';

const messages: Record<string, [string, string]> = {
  registration_confirmed: ['Your registration is confirmed!', 'Je aanmelding is bevestigd!'],
  registration_confirm: ['Your registration is confirmed!', 'Je aanmelding is bevestigd!'],
  registration_waiting_list: ['You are on the waiting list. No place is reserved yet.', 'Je staat op de wachtlijst. Er is nog geen plek gereserveerd.'],
  registration_undecided: ['You will receive a reminder about this dinner. No place is reserved.', 'Je ontvangt een herinnering voor dit diner. Er is geen plek gereserveerd.'],
  registration_cancel: ['Your registration has been cancelled.', 'Je aanmelding is geannuleerd.'],
  registration_cancelled: ['Your registration has been cancelled.', 'Je aanmelding is geannuleerd.'],
  registration_details: ['Your registration details have been updated.', 'Je aanmeldgegevens zijn bijgewerkt.'],
  registration_no_show: ['The organizer marked your registration as absent.', 'De organisator heeft je aanmelding als afwezig gemarkeerd.'],
  organizer_registration_update: ['The organizer updated your registration. Please check your details.', 'De organisator heeft je aanmelding aangepast. Controleer je gegevens.'],
  waiting_list_promoted: ['A place is available: your registration is confirmed!', 'Er is een plek vrijgekomen: je aanmelding is bevestigd!'],
  gathering_updated: ['The dinner details have changed. Please check the time and location below.', 'De gegevens van het diner zijn gewijzigd. Controleer de tijd en locatie hieronder.'],
  gathering_cancelled: ['Unfortunately this dinner has been cancelled.', 'Helaas is dit diner geannuleerd.'],
  reminder_confirmed: ['See you at dinner! Your place is confirmed.', 'Tot bij het diner! Je plek is bevestigd.'],
  reminder_undecided: ['Still interested? Confirm before Saturday at 16:00 to request a place.', 'Nog interesse? Bevestig voor zaterdag 16:00 om een plek aan te vragen.'],
  organizer_signup: ['A new dinner registration', 'Een nieuwe aanmelding voor het diner'],
  volunteer_signup: ['A chef or helper chef has registered. Check the organizer panel.', 'Een kok of hulpkok heeft zich aangemeld. Bekijk het beheerpaneel.'],
  organizer_cancellation: ['A dinner registration has been cancelled', 'Een aanmelding voor het diner is geannuleerd'],
  volunteer_cancellation: ['A chef or helper chef has cancelled. Check the organizer panel.', 'Een kok of hulpkok heeft geannuleerd. Bekijk het beheerpaneel.'],
  late_dietary_change: ['Dietary details changed after the deadline. Check the organizer panel before preparing food.', 'Dieetgegevens zijn na de deadline gewijzigd. Bekijk het beheerpaneel voordat je gaat koken.'],
  vacancy: ['A place became available on the dinner date. Contact the waiting list from the organizer panel.', 'Op de dag van het diner is een plek vrijgekomen. Neem via het beheerpaneel contact op met de wachtlijst.'],
};
export const notificationTemplates = Object.keys(messages);
export const organizerTemplates = ['organizer_signup', 'organizer_cancellation', 'volunteer_signup', 'volunteer_cancellation', 'late_dietary_change', 'vacancy'];
const escape = (value: string) => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]!);

export function notificationApplicable(template: string, status: string, eventStatus: string) {
  if (!messages[template]) return false;
  if (template === 'gathering_cancelled') return eventStatus === 'cancelled';
  if (template === 'registration_cancel' || template === 'registration_cancelled' || template === 'registration_no_show') return status === 'cancelled';
  if (template === 'organizer_cancellation') return status === 'cancelled';
  if (eventStatus !== 'scheduled') return false;
  if (['volunteer_cancellation','vacancy'].includes(template)) return status === 'cancelled';
  if (template === 'organizer_signup') return ['confirmed','waiting_list','undecided'].includes(status);
  if (template === 'volunteer_signup') return ['confirmed','waiting_list'].includes(status);
  if (['registration_confirmed', 'registration_confirm', 'waiting_list_promoted', 'reminder_confirmed'].includes(template)) return status === 'confirmed';
  if (['registration_undecided', 'reminder_undecided'].includes(template)) return status === 'undecided';
  if (template === 'registration_waiting_list') return status === 'waiting_list';
  return true;
}

export function renderNotification(input: {
  template: string; locale: 'nl' | 'en'; fullName: string; startsAt: number;
  venue: string; address: string; role: string; extraGuests: number; status: string;
  url?: string; organizer: boolean; invite?: string; email?: string; comments?: string | null;
}) {
  const message = messages[input.template];
  if (!message) return null;
  const nl = input.locale === 'nl';
  const heading = message[nl ? 1 : 0];
  const when = new Intl.DateTimeFormat(nl ? 'nl-NL' : 'en-GB', {
    timeZone: TIMEZONE, dateStyle: 'full', timeStyle: 'short', hourCycle: 'h23',
  }).format(input.startsAt);
  const lines = [heading, input.organizer ? (input.fullName || (nl?'Naam niet opgegeven':'Name not provided')) : `${nl ? 'Hoi' : 'Hi'}${input.fullName.trim()?' '+input.fullName.trim().split(/\s+/)[0]:''},`,
    `${when}\n${input.venue} · ${input.address}`];
  if (input.organizer && ['organizer_signup','organizer_cancellation'].includes(input.template)) {
    const roles: Record<string,string> = nl ? { guest: 'Gast', helper_chef: 'Hulpkok', chef: 'Hoofdchef' } : { guest: 'Guest', helper_chef: 'Helper chef', chef: 'Main Chef' };
    const statuses: Record<string,string> = nl ? { confirmed: 'Bevestigd', waiting_list: 'Wachtlijst', undecided: 'Alleen herinnering', cancelled: 'Geannuleerd' } : { confirmed: 'Confirmed', waiting_list: 'Waiting list', undecided: 'Reminder only', cancelled: 'Cancelled' };
    lines.push((nl ? 'E-mail: ' : 'Email: ') + (input.email ?? ''), (nl ? 'Rol: ' : 'Role: ') + roles[input.role], 'Status: ' + statuses[input.status], (nl ? 'Extra gasten: ' : 'Additional guests: ') + input.extraGuests);
    if (input.comments?.trim()) lines.push((nl ? 'Opmerkingen:\n' : 'Notes:\n') + input.comments.trim());
  }
  if (!input.organizer && input.status === 'confirmed') {
    const due = ((input.role === 'chef' ? 0 : 7) + input.extraGuests * 7);
    const schedule = input.role === 'guest'
      ? (nl ? 'Het diner begint om 19:00. Je bent vanaf 18:00 welkom voor gezelligheid en spelletjes.' : 'Dinner starts at 19:00. You’re welcome to join us for chat and games from 18:00.')
      : (nl ? `Als ${input.role === 'chef' ? 'hoofdchef' : 'hulpkok'} word je om 17:00 verwacht om samen te koken. Het diner begint om 19:00.` : `As a ${input.role === 'chef' ? 'Main Chef' : 'Helper chef'}, please arrive at 17:00 to cook with the team. Dinner starts at 19:00.`);
    const payment = input.role === 'chef'
      ? (nl ? 'Jouw diner is gratis.' : 'Your dinner is free.') + (due ? (nl ? ` Betaal €${due} voor je extra gasten bij aankomst.` : ` Pay €${due} for your additional guests on arrival.`) : '')
      : (nl ? `Betaal €${due} bij aankomst.` : `Pay €${due} on arrival.`);
    lines.push(schedule + ' ' + payment);
  }
  const label = input.organizer ? (nl ? 'Beheerpaneel' : 'Organizer panel') : (nl ? 'Mijn aanmelding beheren' : 'Manage my registration');
  if (!input.organizer && input.role === 'chef' && input.status === 'confirmed' &&
      ['registration_confirmed','registration_confirm','waiting_list_promoted'].includes(input.template)) {
    lines.push(...chefConfirmationCopy(input.locale));
  }
  if (input.url) lines.push(`${label}: ${input.url}`);
  if (!input.organizer && input.url) lines.push(nl ? 'Annuleren kan tot zaterdag 16:00 vóór het diner. Gegevens wijzigen kan tot het diner begint. Houd je privélink voor jezelf.' : 'Cancel by 16:00 on the Saturday before dinner. You can update details until dinner starts. Keep your private link to yourself.');
  if (!input.organizer && input.url && input.status === 'confirmed' && input.role !== 'chef') lines.push(registrationCopy[input.locale].lateContribution);
  const communityLabel = nl ? 'Sluit je aan bij onze WhatsApp-community' : 'Join our WhatsApp community';
  if (!input.organizer && input.invite) lines.push(nl ? 'Heb je nog vragen of opmerkingen?' : 'Do you have any questions or comments?', communityLabel + ': ' + input.invite, nl ? 'Stel ze gerust via WhatsApp en leer de community kennen. Deelname is vrijwillig voor gasten; hoofdchefs gebruiken de community om af te stemmen.' : 'Feel free to ask or share them via WhatsApp and get to know the community. Joining is optional for guests; Main Chefs use the community to coordinate.');
  lines.push('Tilburg Goes Vegan');
  const html = `<!doctype html><html lang="${input.locale}"><body style="margin:0;padding:24px;background:#fdfbf4;color:#23261c;font-family:Arial,sans-serif"><div style="max-width:560px;margin:auto;background:white;border:1px solid #ddd8c8;border-radius:16px;padding:24px;line-height:1.55"><p style="color:#33563a;font-weight:bold">TILBURG GOES VEGAN 🌱</p><h1 style="color:#33563a;font-size:26px">${escape(heading)}</h1>${lines.slice(1).map(line => input.url && line === `${label}: ${input.url}` ? `<p><a href="${escape(input.url)}" style="color:#33563a;text-decoration:underline;font-weight:bold">${label}</a></p>` : input.invite && line === communityLabel + ': ' + input.invite ? `<p><a href="${escape(input.invite)}" style="color:#33563a;text-decoration:underline;font-weight:bold">${communityLabel}</a></p>` : `<p>${escape(line).replaceAll('\n', '<br>')}</p>`).join('')}</div></body></html>`;
  return { subject: `${heading} — Tilburg Goes Vegan`, body: lines.join('\n\n'), html };
}
