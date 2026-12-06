<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import { publicPath, stripLocale } from '$lib/public-paths';
  import { ANALYTICS_PREFERENCE, analyticsPreference, readAnalyticsChoice, matomoPageView, sendMatomoPageView, type AnalyticsChoice } from '$lib/analytics';
  let { enabled }: { enabled: boolean } = $props();
  let mounted = $state(false), open = $state(false), doNotTrack = $state(false);
  let choice = $state<AnalyticsChoice | null>(null);
  let dialog = $state<HTMLDialogElement>();
  let dialogTitle = $state<HTMLHeadingElement>();
  let lastPage = '';
  const readingPrivacy = $derived(stripLocale(page.url.pathname)?.pathname === '/privacy');
  function cancel(event: Event) {
    event.preventDefault();
    if (choice !== null || doNotTrack) open = false;
  }
  const nl = $derived(page.data.locale === 'nl');
  const visible = $derived(enabled && page.status < 400 && !!stripLocale(page.url.pathname) && publicPath(stripLocale(page.url.pathname)!.pathname));
  const prompt = $derived(mounted && visible && (open || (choice === null && !doNotTrack && !readingPrivacy)));
  function keepChoiceVisible() {
    if (!prompt || choice !== null || doNotTrack) return;
    void tick().then(() => {
      if (prompt && choice === null && !doNotTrack && dialog?.isConnected && !dialog.open) {
        dialog.showModal();
        dialogTitle?.focus();
      }
    });
  }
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
    if (!dialog) return;
    if (prompt && !dialog.open) {
      dialog.showModal();
      dialogTitle?.focus();
    } else if (!prompt && dialog.open) dialog.close();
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
  <dialog bind:this={dialog} class="analytics-dialog" aria-labelledby="analytics-title" aria-describedby="analytics-description analytics-details" oncancel={cancel} onclose={keepChoiceVisible} onkeydown={(event) => { if (event.key === 'Escape' && choice === null && !doNotTrack) event.preventDefault(); }}>
    <div class="analytics-content">
    <div class="analytics-leaf" aria-hidden="true">🌱</div>
    <h2 bind:this={dialogTitle} id="analytics-title" tabindex="-1">{nl ? 'Help ons de website verbeteren' : 'Help us improve the website'}</h2>
    <p id="analytics-description">{doNotTrack ? (nl ? 'Je browser vraagt om niet te meten. Dat respecteren we.' : 'Your browser asks not to be tracked. We respect that.') : (nl ? 'Mogen we met Matomo meten welke pagina’s worden bezocht? Zo zien we wat goed werkt en wat beter kan.' : 'May we use Matomo to measure page visits? This helps us see what works and what we can improve.')}</p>
    <p id="analytics-details" class="analytics-details">{doNotTrack ? (nl ? 'Je kunt de website gewoon blijven gebruiken zonder statistieken.' : 'You can keep using the website without analytics.') : (nl ? 'Zonder trackingcookies of formuliergegevens. Matomo ontvangt wel je IP-adres en browsergegevens. Je kunt ook weigeren.' : 'No tracking cookies or form data. Matomo does receive your IP address and browser information. You can also decline.')}</p>
    <a class="analytics-privacy" href={`/${nl ? 'nl' : 'en'}/privacy#analytics`} onclick={() => open = false}>{nl ? 'Lees onze privacyuitleg' : 'Read our privacy notice'}</a>
    </div>
    <div class="analytics-buttons">
      {#if !doNotTrack}<button type="button" onclick={() => choose('granted')}>{nl ? 'Toestaan' : 'Allow'}</button>{/if}
      <button type="button" onclick={() => choose('denied')}>{doNotTrack ? (nl ? 'Sluiten' : 'Close') : (nl ? 'Niet toestaan' : 'Decline')}</button>
    </div>
    {#if !doNotTrack}<p class="analytics-hint">{nl ? 'Je keuze heeft geen invloed op je aanmelding. Je kunt die later wijzigen via Statistiekvoorkeuren.' : 'Your choice does not affect registration. You can change it later under Analytics preferences.'}</p>{/if}
  </dialog>
{/if}

<style>
  .analytics-preferences { padding: 14px 20px; text-align: center; font-size: .9rem; color: var(--color-inksoft); }
  .analytics-preferences button { text-decoration: underline; text-underline-offset: 3px; cursor: pointer; min-height: 44px; }
  .analytics-dialog { position: fixed; inset: 0; margin: auto; width: min(520px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); padding: clamp(24px, 5vw, 36px); overflow: hidden; border: 1px solid var(--color-line); border-radius: 22px; background: var(--color-paper); color: var(--color-ink); box-shadow: 0 20px 70px #16251840; text-align: center; }
  .analytics-dialog[open] { display: flex; flex-direction: column; }
  .analytics-content { min-height: 0; overflow-y: auto; padding: 3px; }
  .analytics-dialog::backdrop { background: #17241ab3; backdrop-filter: blur(3px); }
  :global(body:has(.analytics-dialog[open])) { overflow: hidden; }
  .analytics-leaf { display: grid; place-items: center; width: 58px; height: 58px; margin: 0 auto 18px; border-radius: 50%; background: #e0f1e4; font-size: 30px; }
  .analytics-dialog h2 { margin: 0 0 16px; font-size: clamp(1.45rem, 5vw, 1.8rem); line-height: 1.2; color: var(--color-forest); outline: none; }
  .analytics-dialog p { margin: 0 0 14px; font-size: 1.08rem; line-height: 1.55; }
  .analytics-dialog .analytics-details { font-size: 1rem; color: var(--color-inksoft); }
  .analytics-privacy { display: inline-block; margin: 0; padding: 6px; color: var(--color-forest); text-decoration: underline; text-underline-offset: 3px; font-size: 1rem; }
  .analytics-buttons { display: flex; flex-shrink: 0; gap: 12px; margin-top: 20px; }
  .analytics-buttons button { flex: 1; min-height: 50px; padding: 12px 14px; border: 1.5px solid var(--color-forest); border-radius: 10px; background: white; color: var(--color-forest); cursor: pointer; font-size: 1.05rem; font-weight: 600; line-height: 1.3; }
  .analytics-buttons button:hover { background: var(--color-forest); color: white; }
  .analytics-buttons button:focus-visible, .analytics-privacy:focus-visible { outline: 3px solid var(--color-rasp); outline-offset: 3px; }
  .analytics-dialog .analytics-hint { flex-shrink: 0; margin: 18px 0 0; font-size: .9rem; line-height: 1.5; color: var(--color-inksoft); }
  @media(max-width:360px) { .analytics-buttons { flex-direction: column; } }
</style>
