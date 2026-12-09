<script lang="ts">
  import { getLocaleStore } from '$lib/locale-context';
  let { data, form } = $props();
  const locale = getLocaleStore();
  let nl = $derived($locale === 'nl');
</script>

<h2>Blog</h2>
{#if form?.error}<p role="alert">
    {form.error === 'conflict'
      ? nl
        ? 'Dit bericht is ondertussen gewijzigd. Herlaad de pagina.'
        : 'This post changed. Reload before editing.'
      : form.error === 'slug'
        ? nl
          ? 'Deze titel is al in gebruik.'
          : 'This title is already in use.'
        : nl
          ? 'Controleer de velden.'
          : 'Check the fields.'}
  </p>{/if}
{#if data.saved}<p role="status">{nl ? 'Opgeslagen.' : 'Saved.'}</p>{/if}
<ul>
  {#each data.rows as post}<li>
      <a href={'/admin/blog?edit=' + post.id}>{post.title}</a> · {post.published_at
        ? nl
          ? 'Gepubliceerd'
          : 'Published'
        : nl
          ? 'Concept'
          : 'Draft'}
    </li>{/each}
</ul>
{#if data.selected}<a href="/admin/blog">+ {nl ? 'Nieuw bericht' : 'New post'}</a>{/if}
{#key data.selected?.id + ':' + data.selected?.version}
  <form method="POST" action="?/save" class="blog-editor card">
    <h3>
      {data.selected
        ? nl
          ? 'Bericht bewerken'
          : 'Edit post'
        : nl
          ? 'Bericht toevoegen'
          : 'Add post'}
    </h3>
    <input type="hidden" name="id" value={data.selected?.id ?? ''} /><input
      type="hidden"
      name="version"
      value={data.selected?.version ?? 0}
    />
    <label
      >{nl ? 'Titel' : 'Title'}<input
        name="title"
        required
        maxlength="160"
        value={data.selected?.title ?? ''}
      /></label
    >
    <small
      >{nl
        ? 'De URL wordt automatisch van de titel gemaakt.'
        : 'The URL is created automatically from the title.'}</small
    >
    <label
      >{nl ? 'Korte introductie' : 'Short introduction'}<textarea
        name="excerpt"
        required
        maxlength="400"
        rows="3">{data.selected?.excerpt ?? ''}</textarea
      ></label
    >
    <label
      >{nl ? 'Bericht' : 'Post'}<textarea name="body" required maxlength="30000" rows="14"
        >{data.selected?.body ?? ''}</textarea
      ></label
    >
    <small
      >{nl
        ? 'Gebruik een lege regel voor een nieuwe alinea.'
        : 'Leave a blank line between paragraphs.'}</small
    >
    <label
      >{nl ? 'Auteur (optioneel)' : 'Author (optional)'}<input
        name="author"
        maxlength="120"
        value={data.selected?.author ?? ''}
      /></label
    >
    <label
      >{nl ? 'SEO-omschrijving (optioneel)' : 'SEO description (optional)'}<textarea
        name="metaDescription"
        maxlength="320"
        rows="2">{data.selected?.meta_description ?? ''}</textarea
      ></label
    >
    <label class="check"
      ><input type="checkbox" name="published" checked={!!data.selected?.published_at} />{nl
        ? 'Publiceren'
        : 'Publish'}</label
    >
    <button class="button" type="submit">{nl ? 'Opslaan' : 'Save'}</button>
  </form>
  {#if data.selected}<form
      method="POST"
      action="?/delete"
      onsubmit={(e) => {
        if (!confirm(nl ? 'Bericht definitief verwijderen?' : 'Permanently delete this post?'))
          e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={data.selected.id} /><input
        type="hidden"
        name="version"
        value={data.selected.version}
      /><button type="submit">{nl ? 'Bericht verwijderen' : 'Delete post'}</button>
    </form>{/if}
{/key}

<style>
  .blog-editor {
    padding: 24px;
    margin-block: 24px;
    display: grid;
    gap: 16px;
    max-width: 760px;
  }
  .blog-editor label {
    display: grid;
    gap: 6px;
    min-width: 0;
  }
  .blog-editor input:not([type='checkbox']),
  .blog-editor textarea {
    display: block;
    width: 100%;
    min-height: 44px;
    padding: 11px 13px;
    border: 1px solid #b8b9af;
    border-radius: 3px;
    background: var(--color-paper);
    color: var(--color-inksoft);
  }
  .blog-editor textarea {
    resize: vertical;
  }
  .blog-editor .check {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .blog-editor .check input {
    width: 18px;
    height: 18px;
    accent-color: var(--color-forest);
  }
  li {
    margin-block: 12px;
  }
</style>
