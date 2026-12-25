<script lang="ts">
  import '../app.css';
  import { setContext, untrack } from 'svelte';
  import { writable } from 'svelte/store';
  import { LOCALE_CONTEXT } from '$lib/locale-context';
  import type { Locale } from '$lib/i18n';
  import Seo from '$lib/components/Seo.svelte';
  import Analytics from '$lib/components/Analytics.svelte';
  import LanguageLinks from '$lib/components/LanguageLinks.svelte';
  import PublicHeader from '$lib/components/PublicHeader.svelte';
  import Supporters from '$lib/components/Supporters.svelte';
  import { page } from '$app/state';
  import { publicPath, stripLocale } from '$lib/public-paths';
  let { data, children } = $props();
  const quickSignup=$derived(/^\/r\/\d{4}-\d{2}-\d{2}$/.test(stripLocale(page.url.pathname)?.pathname??page.url.pathname));
  const recipeDetail = $derived(
    /^\/recipes\/[^/]+$/.test(stripLocale(page.url.pathname)?.pathname ?? page.url.pathname),
  );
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
  {#if quickSignup}<header class="quick-signup-toolbar"><div class="page-width"><a href={'/'+data.locale+'/'}>← Tilburg Goes Vegan</a><LanguageLinks/></div></header>{:else}<PublicHeader locale={data.locale} hideOnMobile={recipeDetail} />{/if}
  {#if recipeDetail}<header class="recipe-mobile-header">
      <a class="skip-link" href="#main"
        >{data.locale === 'nl' ? 'Naar inhoud' : 'Skip to content'}</a
      >
      <div class="page-width recipe-toolbar-row">
        <a class="recipe-back" href={'/' + data.locale + '/recipes'}
          >← {data.locale === 'nl' ? 'Recepten' : 'Recipes'}</a
        ><LanguageLinks />
      </div>
    </header>{/if}
{/if}
{@render children()}
{#if publicPath(stripLocale(page.url.pathname)?.pathname ?? page.url.pathname) && page.status < 400}<Supporters nl={data.locale === 'nl'} />{/if}
<Analytics enabled={data.analyticsEnabled} />

<style>
  .quick-signup-toolbar{border-bottom:1px solid var(--color-line);background:var(--color-paper)}.quick-signup-toolbar>div{max-width:560px;display:flex;justify-content:space-between;align-items:center;gap:12px;padding-block:15px}.quick-signup-toolbar a{font-size:.85rem;text-decoration:none}
  .recipe-mobile-header {
    display: none;
  }
  @media (max-width: 767px) {
    .recipe-mobile-header {
      display: block;
      position: sticky;
      top: 0;
      z-index: 40;
      background: var(--color-paper);
      padding-top: env(safe-area-inset-top, 0px);
      border-bottom: 1px solid var(--color-line);
    }
    .recipe-toolbar-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 56px;
      gap: 12px;
    }
    .recipe-back {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      text-decoration: none;
      color: var(--color-forest);
    }
  }
@media(max-width:600px){.quick-signup-toolbar>div{width:100%;padding:8px 22px;min-height:56px}.quick-signup-toolbar{position:relative}}
</style>
