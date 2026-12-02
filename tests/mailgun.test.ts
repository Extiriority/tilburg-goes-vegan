import { expect, it } from 'vitest';
import { stagingMailgunSettings } from '../src/lib/server/email/mailgun';

it('keeps sandbox mail on US SMTP and uses EU SMTP for the confirmed custom domain', () => {
  expect(stagingMailgunSettings('postmaster@sandbox123.mailgun.org')?.host).toBe('smtp.mailgun.org');
  expect(stagingMailgunSettings('noregt@mailgun.tilburggoesvegan.nl')).toEqual({
    host: 'smtp.eu.mailgun.org',
    from: { name: 'Tilburg Goes Vegan', address: 'hallo@mailgun.tilburggoesvegan.nl' },
    replyTo: 'tilburg@goesvegan.nl',
  });
  expect(stagingMailgunSettings('person@unapproved.example')).toBeNull();
  expect(stagingMailgunSettings(undefined)).toBeNull();
});
