<script lang="ts">
  import type { Locale } from '$lib/i18n';
  let {
    post,
    locale,
    showDate = false,
    headingLevel = 3,
  } = $props<{
    post: {
      slug: string;
      title: string;
      excerpt: string;
      published_at: number | null;
      cover_id?: string | null;
      cover_alt?: string | null;
    };
    locale: Locale;
    showDate?: boolean;
    headingLevel?: 2 | 3;
  }>();
</script>

<article class="blog-card">
  <a href={'/' + locale + '/blog/' + post.slug}
    ><div class="blog-card-text">
      {#if showDate && post.published_at}<p class="blog-date">
          {new Intl.DateTimeFormat(locale === 'nl' ? 'nl-NL' : 'en-GB', {
            dateStyle: 'long',
            timeZone: 'Europe/Amsterdam',
          }).format(post.published_at)}
        </p>{/if}
      {#if headingLevel === 2}<h2>{post.title}</h2>{:else}<h3>{post.title}</h3>{/if}
      <p>{post.excerpt}</p>
    </div>
    {#if post.cover_id}<img
        src={'/media/' + post.cover_id + '?size=thumb'}
        alt={post.cover_alt ?? post.title}
        loading="lazy"
        width="320"
        height="240"
      />{/if}</a
  >
</article>

<style>
  .blog-card {
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--color-line);
    border-radius: 18px;
    background: white;
    min-width: 0;
  }
  .blog-card > a {
    display: flex;
    height: 100%;
    text-decoration: none;
    color: inherit;
    min-height: 210px;
  }
  .blog-card > a:hover {
    background: #f4f7ef;
    box-shadow: inset 0 0 0 1px #33563a55;
  }
  .blog-card > a:focus-visible {
    outline: 3px solid var(--color-forest);
    outline-offset: -3px;
    border-radius: 18px;
  }
  .blog-card-text {
    flex: 1;
    min-width: 0;
    padding: 28px;
    overflow-wrap: anywhere;
  }
  .blog-card h2,
  .blog-card h3 {
    margin: 0 0 10px;
    font-size: 1.35rem;
    line-height: 1.35;
  }
  .blog-card-text > p:last-child {
    margin: 0;
    font-size: 1rem;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .blog-card img {
    flex: 0 0 40%;
    width: 40%;
    max-width: 260px;
    height: auto;
    min-height: 210px;
    object-fit: cover;
    align-self: stretch;
  }
  .blog-date {
    font-size: 0.75rem;
    color: var(--color-inksoft);
    margin: 0 0 10px;
  }
  @media (max-width: 700px) {
    .blog-card-text { padding: 22px; }
    .blog-card > a, .blog-card img { min-height: 180px; }
    .blog-card h2, .blog-card h3 { font-size: 1.2rem; }
  }
</style>
