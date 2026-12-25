import { TIMEZONE } from '../events/schedule.ts';
import { chefConfirmationCopy } from './chef-copy.ts';
import { registrationCopy } from '../../registration-copy.ts';

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);

export function renderLocalConfirmation(input: {
  locale: 'en' | 'nl'; fullName: string; startsAt: number; venue: string; address: string; token: string; stagingOrigin?: string; role?: string;
}) {
  const nl = input.locale === 'nl';
  const name = input.fullName.trim().split(/\s+/)[0];
  const when = new Intl.DateTimeFormat(nl ? 'nl-NL' : 'en-GB', {
    timeZone: TIMEZONE, dateStyle: 'full', timeStyle: 'short', hourCycle: 'h23',
  }).format(input.startsAt);
  const where = input.venue + ' · ' + input.address;
  const url = (input.stagingOrigin ?? 'http://localhost:5173') + '/registration/manage/' + encodeURIComponent(input.token);
  const subject = nl ? 'Je staat op de lijst! 🌱 Tilburg Goes Vegan (test)' : 'You’re on the list! 🌱 Tilburg Goes Vegan (test)';
  const heading = nl ? 'Je aanmelding is bevestigd!' : 'Your registration is confirmed!';
  const greeting = (nl ? 'Hoi' : 'Hi') + (name ? ' ' + name : '') + ',';
  const button = nl ? 'Mijn aanmelding beheren' : 'Manage my registration';
  const deadlineHint = nl
    ? 'Annuleren kan via je privélink tot zaterdag 16:00 vóór het diner. Gegevens wijzigen kan tot het diner begint. Deel deze link niet.'
    : 'Cancel through your private link by 16:00 on the Saturday before dinner. You can update details until dinner starts. Please keep the link to yourself.';
  const hint = deadlineHint + (input.role === 'chef' ? '' : ' ' + registrationCopy[input.locale].lateContribution);
  const local = input.stagingOrigin
    ? (nl ? 'Sandboxtest: meld je aan bij Cloudflare Access om de testsite te openen.' : 'Sandbox test: sign in with Cloudflare Access to open the staging site.')
    : (nl ? 'Sandboxtest: de link werkt alleen op de computer waarop de lokale site draait.' : 'Sandbox test: the link only works on the computer running the local site.');
  const labels = nl ? ['Wanneer', 'Waar'] : ['When', 'Where'];
  const signOff = nl ? 'Tot aan tafel!' : 'See you at the table!';
  const chef = input.role === 'chef' ? chefConfirmationCopy(input.locale) : [];
  const body = [greeting, heading, labels[0]+': '+when+'\n'+labels[1]+': '+where, ...chef, button+': '+url, hint, signOff+'\nTilburg Goes Vegan', local].join('\n\n');
  const html = `<!doctype html><html lang="${input.locale}"><body style="margin:0;background:#fdfbf4;color:#23261c;font-family:Arial,sans-serif;padding:24px">
  <div style="max-width:560px;margin:auto;background:#fff;border:1px solid #ddd8c8;border-radius:16px;padding:24px;line-height:1.55">
    <p style="color:#33563a;font-weight:bold">TILBURG GOES VEGAN 🌱</p>
    <h1 style="color:#33563a;font-size:26px">${heading}</h1><p>${escapeHtml(greeting)}</p>
    <p><strong>${labels[0]}:</strong> ${escapeHtml(when)}<br><strong>${labels[1]}:</strong> ${escapeHtml(where)}</p>
    ${chef.map(line => `<p>${escapeHtml(line)}</p>`).join('')}
    <p><a href="${escapeHtml(url)}" style="color:#33563a;text-decoration:underline;font-weight:bold">${button}</a></p>
    <p>${hint}</p><p>${signOff}<br>Tilburg Goes Vegan</p><p style="font-size:13px;color:#5e6353">${local}</p>
  </div></body></html>`;
  return { subject, body, html };
}
