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
});

it('requires explicit production activation and the confirmed public origin', () => {
  const env={APP_ENV:'production',PRODUCTION_ENABLED:'true',PUBLIC_SITE_ORIGIN:'https://www.tilburggoesvegan.nl'} as App.Platform['env'];
  expect(productionEnabled(env)).toBe(true);
  expect(productionEnabled({...env,PRODUCTION_ENABLED:undefined})).toBe(false);
  expect(productionEnabled({...env,PUBLIC_SITE_ORIGIN:'https://example.invalid'})).toBe(false);
});
