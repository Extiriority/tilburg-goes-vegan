<script lang="ts">
  import { getLocaleStore } from '$lib/locale-context';
  let { data } = $props();
  const locale = getLocaleStore();
  let nl = $derived($locale === 'nl');
</script>

<main class="page-width journal-page">
  <a href={'/' + $locale + '/blog'}>← Blog</a>
  <article class="blog-article">
    <p class="eyebrow">
      {new Intl.DateTimeFormat(nl ? 'nl-NL' : 'en-GB', {
        dateStyle: 'long',
        timeZone: 'Europe/Amsterdam',
      }).format(data.post.published_at!)}
    </p>
    <h1 class="section-title">{data.post.title}</h1>
    {#if data.post.author}<p>{nl ? 'Door' : 'By'} {data.post.author}</p>{/if}
    <p class="section-intro">{data.post.excerpt}</p>
    {#each data.post.body.split(/\n\s*\n/) as paragraph}<p class="blog-paragraph">
        {paragraph}
      </p>{/each}
  </article>
  <a href={'/' + $locale + '/faq'}>{nl ? 'Vragen over meedoen?' : 'Questions about joining?'} →</a>
</main>
