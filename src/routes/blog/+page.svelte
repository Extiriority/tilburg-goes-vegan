<script lang="ts">
  import BlogCard from '$lib/components/BlogCard.svelte';
  import { getLocaleStore } from '$lib/locale-context';
  let { data } = $props();
  const locale = getLocaleStore();
  let nl = $derived($locale === 'nl');
</script>

<main id="main" class="page-width journal-page">
  <a href={'/' + $locale + '/'}>← Tilburg Goes Vegan</a>
  <p class="eyebrow">{nl ? 'Aan onze tafel' : 'Around our table'}</p>
  <h1 class="section-title">{nl ? 'Verhalen uit de community' : 'Community stories'}</h1>
  <p class="section-intro">
    {nl
      ? 'Nieuws, ontmoetingen en verhalen uit onze keuken.'
      : 'News, connections and stories from our kitchen.'}
  </p>
  {#if data.posts.length}<div class="blog-cards">
      {#each data.posts as post}<BlogCard
          {post}
          locale={$locale}
          showDate
          headingLevel={2}
        />{/each}
    </div>{:else}<div class="blog-empty">
      <span aria-hidden="true">🌱</span>
      <h2>{nl ? 'Hier groeit iets moois' : 'Stories are growing here'}</h2>
      <p>
        {nl
          ? 'Binnenkort delen we hier verhalen van onze community. Schuif intussen gezellig aan.'
          : 'Our community stories will appear here soon. In the meantime, join us at the table.'}
      </p>
      <a href={'/' + $locale + '/#join'}>{nl ? 'Schuif aan' : 'Join the table'} →</a>
    </div>{/if}<a href={'/' + $locale + '/faq'}
    >{nl ? 'Veelgestelde vragen' : 'Frequently asked questions'} →</a
  >
</main>
