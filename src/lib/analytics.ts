import { publicPath, stripLocale } from './public-paths';

export const MATOMO_ENDPOINT = 'https://stats.noregt.com/matomo.php';
export const ANALYTICS_PREFERENCE = 'tgv-analytics-v1';
const origin = 'https://www.tilburggoesvegan.nl';
export type AnalyticsChoice = 'granted' | 'denied';

export function readAnalyticsChoice(value: string | null, now = Date.now()): AnalyticsChoice | null {
  try {
    const saved = JSON.parse(value ?? 'null');
    return saved && (saved.choice === 'granted' || saved.choice === 'denied') &&
      Number.isFinite(saved.until) && saved.until > now ? saved.choice : null;
  } catch { return null; }
}

export function analyticsPreference(choice: AnalyticsChoice, now = Date.now()) {
  return JSON.stringify({ choice, until: now + 180 * 86400000 });
}

/** A deliberately small Matomo HTTP API payload: no user IDs, form data or referrers. */
export function matomoPageView(url: URL, title: string, options: {
  enabled: boolean; consent: boolean; doNotTrack: boolean; status: number;
}) {
  const localized = stripLocale(url.pathname);
  if (!options.enabled || !options.consent || options.doNotTrack || options.status >= 400 ||
      url.origin !== origin || !localized || !publicPath(localized.pathname)) return null;
  return new URLSearchParams({
    idsite: '2', rec: '1', apiv: '1', cookie: '0', send_image: '0',
    url: origin + url.pathname, action_name: title.slice(0, 320),
  });
}

export async function sendMatomoPageView(body: URLSearchParams, send: typeof fetch = fetch) {
  try {
    // Omit cookies and the browser referrer, including when returning from a private link.
    // No remote JavaScript runs on the page or gains access to registration forms.
    await send(MATOMO_ENDPOINT, {
      method: 'POST', body, mode: 'no-cors', credentials: 'omit',
      referrerPolicy: 'no-referrer', redirect: 'error', cache: 'no-store', keepalive: true,
    });
  } catch { /* Analytics must never interrupt registration or navigation. */ }
}
