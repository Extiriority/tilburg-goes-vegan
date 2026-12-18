<script lang="ts">
  import { getLocaleStore } from '$lib/locale-context';
  let { data } = $props();
  const locale = getLocaleStore();
  let nl = $derived($locale === 'nl');
</script>

<main id="main" class="page-width journal-page">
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
    {#if data.blogPhoto}<figure class="blog-cover">
        <img
          src={'/media/' + data.blogPhoto.id}
          srcset={'/media/' +
            data.blogPhoto.id +
            '?size=thumb 640w, /media/' +
            data.blogPhoto.id +
            ' 1600w'}
          sizes="(max-width:800px) 100vw, 760px"
          alt={data.blogPhoto.alt_text}
          width={data.blogPhoto.width}
          height={data.blogPhoto.height}
        />
      </figure>{/if}
    {#each data.blocks as block (block.id)}
      {#if block.type === 'text'}
        {#each block.text.split(/\n\s*\n/) as paragraph}<p class="blog-paragraph">
            {paragraph}
          </p>{/each}
      {:else}
        {@const photo = data.photos.find((photo) => photo.slot === block.id)}
        {#if photo}<figure class="blog-cover">
            <img
              src={'/media/' + photo.id}
              srcset={`/media/${photo.id}?size=thumb 640w, /media/${photo.id} 1600w`}
              sizes="(max-width:800px) 100vw, 760px"
              alt={photo.alt_text}
              width={photo.width}
              height={photo.height}
              loading="lazy"
            />
            {#if block.caption}<figcaption>{block.caption}</figcaption>{/if}
          </figure>{/if}
      {/if}
    {/each}
  </article>
  <a href={'/' + $locale + '/faq'}>{nl ? 'Vragen over meedoen?' : 'Questions about joining?'} →</a>
</main>

<style>
  .blog-cover {
    margin: 28px 0;
  }
  .blog-cover img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 18px;
  }
  figcaption {
    margin-top: 10px;
    font-size: 0.9rem;
    color: var(--color-inksoft);
  }
</style>
