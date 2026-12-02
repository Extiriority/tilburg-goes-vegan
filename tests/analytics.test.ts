import { expect, it, vi } from 'vitest';
import { analyticsPreference, readAnalyticsChoice, matomoPageView, sendMatomoPageView, MATOMO_ENDPOINT } from '../src/lib/analytics';

const allowed = { enabled: true, consent: true, doNotTrack: false, status: 200 };
it('never measures private, staging, error or unconsented pages', () => {
  for (const path of ['/admin', '/admin/login', '/registration/manage/private-token', '/en/admin', '/nl/registration/manage/private-token', '/unknown']) {
    expect(matomoPageView(new URL('https://www.tilburggoesvegan.nl' + path), 'Private name', allowed)).toBeNull();
  }
  for (const options of [{ ...allowed, enabled: false }, { ...allowed, consent: false }, { ...allowed, doNotTrack: true }, { ...allowed, status: 404 }]) {
    expect(matomoPageView(new URL('https://www.tilburggoesvegan.nl/nl/'), 'Home', options)).toBeNull();
  }
  expect(matomoPageView(new URL('https://tilburg-goes-vegan-staging.example.workers.dev/nl/'), 'Home', allowed)).toBeNull();
});

it('sends only public page data, stripping queries, anchors, referrers and visitor IDs', () => {
  const body = matomoPageView(new URL('https://www.tilburggoesvegan.nl/en/recipes/pancakes?email=private@example.invalid#private-token'), 'Pancakes', allowed)!;
  expect(Object.fromEntries(body)).toEqual({ idsite: '2', rec: '1', apiv: '1', cookie: '0', send_image: '0', url: 'https://www.tilburggoesvegan.nl/en/recipes/pancakes', action_name: 'Pancakes' });
  expect(body.toString()).not.toContain('private');
});

it('expires choices after 180 days and rejects broken or missing preferences', () => {
  const saved = analyticsPreference('granted', 100);
  expect(readAnalyticsChoice(saved, 101)).toBe('granted');
  expect(readAnalyticsChoice(saved, 100 + 180 * 86400000)).toBeNull();
  expect(readAnalyticsChoice(analyticsPreference('denied', 100), 101)).toBe('denied');
  for (const value of [null, 'bad', '{"choice":"granted"}', '{"choice":"anything","until":999}']) expect(readAnalyticsChoice(value, 101)).toBeNull();
});

it('omits cookies/referrers and tolerates blocked analytics requests', async () => {
  const send = vi.fn().mockRejectedValue(new Error('blocked'));
  const body = new URLSearchParams({ idsite: '2' });
  await expect(sendMatomoPageView(body, send)).resolves.toBeUndefined();
  expect(send).toHaveBeenCalledWith(MATOMO_ENDPOINT, expect.objectContaining({ method: 'POST', body, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', keepalive: true }));
});
