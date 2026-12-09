<script lang="ts">
  import '../app.css';
  import { setContext, untrack } from 'svelte';
  import { writable } from 'svelte/store';
  import { LOCALE_CONTEXT } from '$lib/locale-context';
  import type { Locale } from '$lib/i18n';
  import Seo from '$lib/components/Seo.svelte';
  import Analytics from '$lib/components/Analytics.svelte';
  import PublicHeader from '$lib/components/PublicHeader.svelte';
  import { page } from '$app/state';
  import { publicPath, stripLocale } from '$lib/public-paths';
  let { data, children } = $props();
  // One store per layout instance, never shared between SSR requests.
  const locale = writable<Locale>(untrack(() => data.locale));
  setContext(LOCALE_CONTEXT, locale);
  $effect(() => {
    locale.set(data.locale);
  });
  $effect(() => {
    document.documentElement.lang = $locale;
  });
</script>

<Seo />
{#if publicPath(stripLocale(page.url.pathname)?.pathname ?? page.url.pathname)}
  <PublicHeader locale={data.locale} />
{/if}
{@render children()}
<Analytics enabled={data.analyticsEnabled} />
