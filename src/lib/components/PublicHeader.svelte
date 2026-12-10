<script lang="ts">
  import LanguageLinks from './LanguageLinks.svelte';
  import { siteCopy } from '$lib/site-copy';
  import { page } from '$app/state';
  let { locale, hideOnMobile = false }: { locale: 'nl' | 'en'; hideOnMobile?: boolean } = $props();
  let t = $derived(siteCopy[locale]);
</script>

<a class="skip-link" class:mobile-hidden={hideOnMobile} href="#main">{t.skip}</a>
<header class="site-header" class:mobile-hidden={hideOnMobile}>
  <nav
    class="page-width nav-row"
    aria-label={locale === 'nl' ? 'Hoofdnavigatie' : 'Main navigation'}
  >
    <a class="brand" href={'/' + locale + '/'} aria-label="Tilburg Goes Vegan"
      ><img src="/img/logo.jpg" alt="" width="38" height="38" /><span
        >Tilburg<br class="mobile-break" /> Goes Vegan</span
      ></a
    >
    <div class="nav-links">
      <a href={'/' + locale + '/#evening'}>{t.evening}</a><a href={'/' + locale + '/#agenda'}
        >{t.agenda}</a
      ><a href={'/' + locale + '/#recipes'}>{t.recipes}</a>
    </div>
    <div class="header-page-links">
      <a
        href={'/' + locale + '/blog'}
        aria-current={page.url.pathname.includes('/blog') ? 'page' : undefined}>Blog</a
      ><a
        href={'/' + locale + '/faq'}
        aria-current={page.url.pathname.endsWith('/faq') ? 'page' : undefined}>FAQ</a
      >
    </div>
    <LanguageLinks /><a class="button nav-cta" href={'/' + locale + '/#join'}>{t.join}</a>
  </nav>
</header>

<style>
  @media (max-width: 767px) {
    .mobile-hidden {
      display: none;
    }
  }

  .nav-row {
    gap: 18px;
  }
  .nav-links {
    gap: 18px;
  }
  .header-page-links {
    display: flex;
    align-items: center;
    gap: 16px;
    font-size: 0.9rem;
  }
  .header-page-links a {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
    text-decoration: none;
  }
  .header-page-links a[aria-current='page'] {
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 5px;
  }
  @media (max-width: 1023px) {
    .header-page-links {
      margin-left: auto;
    }
  }
  @media (max-width: 639px) {
    .nav-row {
      gap: 8px;
    }
    .nav-cta {
      display: none;
    }
    .header-page-links {
      gap: 12px;
    }
    .brand {
      font-size: 0.85rem;
    }
    .brand img {
      width: 30px;
      height: 30px;
    }
  }
  @media (max-width: 359px) {
    .nav-row {
      flex-wrap: wrap;
      padding-top: 8px;
      gap: 0 12px;
    }
    .header-page-links {
      order: 4;
      flex-basis: 100%;
      justify-content: center;
      gap: 28px;
    }
    .header-page-links a {
      min-height: 36px;
    }
  }
</style>
