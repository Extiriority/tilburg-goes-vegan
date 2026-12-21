import { expect, it } from 'vitest';
import { notificationApplicable, renderNotification } from '../src/lib/server/email/notifications';
import { productionEnabled } from '../src/lib/server/runtime';

it('omits obsolete confirmations, reminders and promotions after cancellation', () => {
  for (const template of ['registration_confirmed','registration_confirm','waiting_list_promoted','reminder_confirmed']) {
    expect(notificationApplicable(template,'cancelled','scheduled')).toBe(false);
    expect(notificationApplicable(template,'confirmed','cancelled')).toBe(false);
    expect(notificationApplicable(template,'confirmed','scheduled')).toBe(true);
  }
  expect(notificationApplicable('gathering_cancelled','confirmed','cancelled')).toBe(true);
  expect(notificationApplicable('unknown','confirmed','scheduled')).toBe(false);
});

it('escapes live mail and uses group/chef on-site pricing without test wording', () => {
  const mail=renderNotification({template:'registration_confirmed',locale:'nl',fullName:'<img> Test',startsAt:Date.parse('2026-12-07T18:00:00Z'),venue:'V39 & co',address:'Tilburg',role:'chef',extraGuests:2,status:'confirmed',organizer:false,url:'https://www.tilburggoesvegan.nl/registration/manage/synthetic'})!;
  expect(mail.body).toContain('€14');
  expect(mail.html).toContain('&lt;img&gt;');
  expect(mail.html).toContain('V39 &amp; co');
  expect(mail.subject).not.toContain('(test)');
  expect(mail.body).not.toContain('Cloudflare Access');
  expect(mail.body).toContain('19:00');
  expect(mail.body).toContain('zaterdag 16:00');
  const url='https://www.tilburggoesvegan.nl/registration/manage/synthetic';
  expect(mail.body).toContain('Mijn aanmelding beheren: '+url);
  expect(mail.html).toContain(`href="${url}"`);
  expect(mail.html.match(/Mijn aanmelding beheren/g)).toHaveLength(1);
  expect(mail.html.replace(/<[^>]*>/g,'')).not.toContain(url);
});

it('requires explicit production activation and the confirmed public origin', () => {
  const env={APP_ENV:'production',PRODUCTION_ENABLED:'true',PUBLIC_SITE_ORIGIN:'https://www.tilburggoesvegan.nl'} as App.Platform['env'];
  expect(productionEnabled(env)).toBe(true);
  expect(productionEnabled({...env,PRODUCTION_ENABLED:undefined})).toBe(false);
  expect(productionEnabled({...env,PUBLIC_SITE_ORIGIN:'https://example.invalid'})).toBe(false);
});

it('politely requests a late-absence contribution only from confirmed paying participants', () => {
  const input={template:'registration_confirmed',locale:'nl' as const,fullName:'Test guest',startsAt:Date.parse('2027-01-04T18:00:00Z'),venue:'V39',address:'Tilburg',role:'guest',extraGuests:0,status:'confirmed',organizer:false,url:'https://example.invalid/manage'};
  expect(renderNotification(input)!.body).toContain('bijdrage van €7 per persoon alsnog op prijs');
  expect(renderNotification({...input,locale:'en'})!.body).toContain('still appreciate your €7 contribution');
  for(const status of ['waiting_list','undecided','cancelled']) expect(renderNotification({...input,status})!.body).not.toContain('alsnog op prijs');
  expect(renderNotification({...input,role:'chef'})!.body).not.toContain('alsnog op prijs');
  expect(renderNotification({...input,organizer:true})!.body).not.toContain('alsnog op prijs');
});

it('explains chef groceries and coordination only in participant chef confirmations', () => {
  const input={template:'registration_confirmed',locale:'en' as const,fullName:'Test chef',startsAt:Date.parse('2026-12-07T18:00:00Z'),venue:'V39',address:'Tilburg',role:'chef',extraGuests:0,status:'confirmed',organizer:false};
  const mail=renderNotification(input)!;
  expect(mail.body).toContain('We reimburse the full cost.');
  expect(mail.body).toContain('before you shop');
  expect(mail.html).toContain('which ingredients we already have');
  for (const role of ['guest','helper_chef']) expect(renderNotification({...input,role})?.body).not.toContain('buy the groceries');
  expect(renderNotification({...input,template:'registration_cancel',status:'cancelled'})?.body).not.toContain('buy the groceries');
  expect(renderNotification({...input,template:'waiting_list_promoted',locale:'nl'})?.body).toContain('We vergoeden de volledige kosten.');
});


it('notifies organizers for confirmed, waiting-list and reminder-only signups, without cancelled records', () => {
  for (const status of ['confirmed','waiting_list','undecided']) expect(notificationApplicable('organizer_signup',status,'scheduled')).toBe(true);
  expect(notificationApplicable('organizer_signup','cancelled','scheduled')).toBe(false);
  expect(notificationApplicable('organizer_signup','confirmed','cancelled')).toBe(false);
});


it.each(['en','nl'] as const)('uses the saved role for arrival guidance and preserves group pricing (%s)', locale => {
  const input={template:'registration_confirmed',locale,fullName:'Example',startsAt:Date.parse('2026-12-07T18:00:00Z'),venue:'V39',address:'Tilburg',extraGuests:0,status:'confirmed',organizer:false};
  const guest=renderNotification({...input,role:'guest'})!;
  expect(guest.body).toContain('19:00');
  expect(guest.body).toContain('18:00');
  expect(guest.body).not.toContain('17:00');
  expect(guest.body).toContain(locale==='nl'?'Betaal €7 bij aankomst.':'Pay €7 on arrival.');
  expect(renderNotification({...input,role:'guest',extraGuests:2})?.body).toContain('€21');
  for(const role of ['helper_chef','chef']) {
    const mail=renderNotification({...input,role})!;
    expect(mail.body).toContain('17:00');
    expect(mail.html).toContain('17:00');
    expect(mail.body).toContain('19:00');
    expect(mail.body).not.toContain('18:00');
    expect(mail.body).toContain(role==='chef'?(locale==='nl'?'Jouw diner is gratis.':'Your dinner is free.'):(locale==='nl'?'Betaal €7 bij aankomst.':'Pay €7 on arrival.'));
    expect(renderNotification({...input,role,status:'waiting_list',template:'registration_waiting_list'})?.body).not.toContain('17:00');
  }
  const group=renderNotification({...input,role:'chef',extraGuests:2})!;
  expect(group.body).toContain(locale==='nl'?'Betaal €14 voor je extra gasten bij aankomst.':'Pay €14 for your additional guests on arrival.');
});
