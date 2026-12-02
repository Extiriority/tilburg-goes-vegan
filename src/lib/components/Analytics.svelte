<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import { publicPath, stripLocale } from '$lib/public-paths';
  import { ANALYTICS_PREFERENCE, analyticsPreference, readAnalyticsChoice, matomoPageView, sendMatomoPageView, type AnalyticsChoice } from '$lib/analytics';
  let { enabled }: { enabled: boolean } = $props();
  let mounted = $state(false), open = $state(false), doNotTrack = $state(false);
  let choice = $state<AnalyticsChoice | null>(null);
  let lastPage = '';
  const nl = $derived(page.data.locale === 'nl');
  const visible = $derived(enabled && page.status < 400 && !!stripLocale(page.url.pathname) && publicPath(stripLocale(page.url.pathname)!.pathname));
  function choose(value: AnalyticsChoice) {
    choice = value; open = false;
    try { localStorage.setItem(ANALYTICS_PREFERENCE, analyticsPreference(value)); } catch { /* Choice remains valid for this page session. */ }
  }
  onMount(() => {
    doNotTrack = navigator.doNotTrack === '1' || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
    try { choice = readAnalyticsChoice(localStorage.getItem(ANALYTICS_PREFERENCE)); } catch { /* No stored permission means no tracking. */ }
    mounted = true;
    const sync = (event: StorageEvent) => { if (event.key === ANALYTICS_PREFERENCE || event.key === null) choice = readAnalyticsChoice(event.newValue); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  });
  $effect(() => {
    const url = new URL(page.url), status = page.status;
    const allowed = mounted && visible && choice === 'granted' && !doNotTrack;
    let active = true;
    if (!allowed) { lastPage = ''; return; }
    // Wait for this navigation's public title; never read fields or private-page titles.
    void tick().then(() => {
      if (!active || location.pathname !== url.pathname) return;
      const body = matomoPageView(url, document.title, { enabled, consent: true, doNotTrack, status });
      const key = url.origin + url.pathname;
      if (body && lastPage !== key) { lastPage = key; void sendMatomoPageView(body); }
    });
    return () => { active = false; };
  });
</script>

{#if visible}
  <div class="analytics-preferences"><button type="button" onclick={() => open = !open} aria-expanded={open}>{nl ? 'Statistiekvoorkeuren' : 'Analytics preferences'}</button></div>
  {#if mounted && (open || (choice === null && !doNotTrack))}
    <section class="analytics-notice" aria-label={nl ? 'Optionele statistieken' : 'Optional analytics'}>
      <p>{doNotTrack ? (nl ? 'Je browser vraagt om niet te meten. Dat respecteren we.' : 'Your browser asks not to be tracked. We respect that.') : (nl ? 'Mogen we met Matomo meten welke pagina’s worden bezocht? Zonder trackingcookies of formuliergegevens.' : 'May we use Matomo to measure page visits? No tracking cookies or form data.')}
        <a href={`/${nl ? 'nl' : 'en'}/privacy#analytics`}>Privacy</a></p>
      <div class="analytics-buttons">
        {#if !doNotTrack}<button type="button" onclick={() => choose('granted')}>{nl ? 'Toestaan' : 'Allow'}</button>{/if}
        <button type="button" onclick={() => choose('denied')}>{doNotTrack ? (nl ? 'Sluiten' : 'Close') : (nl ? 'Niet toestaan' : 'Decline')}</button>
      </div>
    </section>
  {/if}
{/if}

<style>
  .analytics-preferences { padding: 12px 20px; text-align: center; font-size: .75rem; color: var(--color-inksoft); }
  .analytics-preferences button { text-decoration: underline; text-underline-offset: 3px; cursor: pointer; min-height: 36px; }
  .analytics-notice { position: fixed; z-index: 100; inset: auto 16px 16px; max-width: 720px; margin-inline: auto; padding: 16px 20px; border: 1px solid var(--color-line); border-radius: 12px; background: var(--color-paper); box-shadow: 0 4px 24px #0002; display: flex; align-items: center; gap: 20px; }
  .analytics-notice p { font-size: .85rem; line-height: 1.5; margin: 0; }
  .analytics-notice a { text-decoration: underline; margin-inline-start: 4px; }
  .analytics-buttons { display: flex; flex-shrink: 0; gap: 8px; }
  .analytics-buttons button { padding: 9px 12px; min-height: 44px; border: 1px solid var(--color-forest); border-radius: 6px; color: var(--color-forest); cursor: pointer; font-size: .8rem; }
  .analytics-buttons button:hover { background: var(--color-paper2); }
  @media(max-width:600px) { .analytics-notice { flex-direction: column; align-items: stretch; gap: 12px; padding: 14px; } .analytics-buttons button { flex: 1; } }
</style>
