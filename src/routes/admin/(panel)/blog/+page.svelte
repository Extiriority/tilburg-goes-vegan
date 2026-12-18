<script lang="ts">
  import BlogBlocksEditor from '$lib/components/BlogBlocksEditor.svelte';
  import { readBlogBlocks } from '$lib/blog-content';
  import PhotoUpload from '$lib/components/RecipePhotoUpload.svelte';
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '@sveltejs/kit';
  import { getLocaleStore } from '$lib/locale-context';
  let { data, form } = $props();
  const locale = getLocaleStore();
  let nl = $derived($locale === 'nl');
  const photoSlots = $derived([
    { id: 'cover', label: nl ? 'Omslagfoto (voor de kaarten)' : 'Cover photo (for cards)' },
    ...readBlogBlocks(data.selected?.blocks, data.selected?.body ?? '')
      .filter((b) => b.type === 'photo')
      .map((b, i) => ({ id: b.id, label: (nl ? 'Foto in bericht ' : 'Post photo ') + (i + 1) })),
  ]);
  let photoBusy = $state(false);
  let saving = $state(false),
    savedToast = $state(false);
  $effect(() => {
    data.selected?.version;
    data.photo?.id;
    if (!data.saved) {
      savedToast = false;
      return;
    }
    savedToast = true;
    const timer = setTimeout(() => {
      savedToast = false;
    }, 3000);
    return () => clearTimeout(timer);
  });
  const saveBlog: SubmitFunction = () => {
    saving = true;
    savedToast = false;
    return async ({ update }) => {
      try {
        await update({ reset: false });
      } finally {
        saving = false;
      }
    };
  };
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
        : form.error === 'photo'
          ? nl
            ? 'Foto niet opgeslagen. Controleer de uitsnede en herlaad bij een gelijktijdige wijziging.'
            : 'Photo could not be saved. Check the crop and reload if the post changed.'
          : nl
            ? 'Controleer de velden.'
            : 'Check the fields.'}
  </p>{/if}
<div class="admin-save-announcement" role="status" aria-live="polite" aria-atomic="true">
  {#if saving}<p class="admin-save-toast admin-save-toast-pending">{nl ? 'Opslaan…' : 'Saving…'}</p>
  {:else if savedToast}{#key data.selected?.version}<p class="admin-save-toast">
        {nl ? 'Opgeslagen.' : 'Saved.'}
      </p>{/key}{/if}
</div>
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
{#if data.selected}<a class="new-post-button" href="/admin/blog"
    ><svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg
    >{nl ? 'Nieuw bericht' : 'New post'}</a
  >{/if}
{#key data.selected?.id + ':' + data.selected?.version}
  <form method="POST" action="?/save" class="blog-editor card" use:enhance={saveBlog}>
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
    <BlogBlocksEditor
      value={data.selected?.blocks}
      body={data.selected?.body ?? ''}
      {nl}
      saved={!!data.selected}
      photos={data.photos}
    />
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
    <button class="button" type="submit" disabled={saving}>{nl ? 'Opslaan' : 'Save'}</button>
  </form>
  {#if data.selected}{#each photoSlots as slot (slot.id)}
      {@const photo = data.photos.find((p) => p.slot === slot.id)}
      <section class="card blog-photo-editor" id={'photo-' + slot.id}>
        <h3>{slot.label}</h3>
        <p class="small">
          {nl
            ? 'Sla tekstwijzigingen op voordat je de foto aanpast.'
            : 'Save text changes before editing the photo.'}
        </p>
        {#if data.mediaReady}<form
            method="POST"
            action="?/photos"
            enctype="multipart/form-data"
            class="form-grid photo-form"
            use:enhance={saveBlog}
          >
            <input type="hidden" name="slot" value={slot.id} /><input
              type="hidden"
              name="id"
              value={data.selected.id}
            /><input type="hidden" name="version" value={data.selected.version} />
            <PhotoUpload
              {nl}
              currentSrc={photo ? '/admin/blog/photo/' + photo.id : undefined}
              onbusy={(busy) => (photoBusy = busy)}
            />
            <button class="button" disabled={photoBusy || saving}
              >{nl
                ? photo
                  ? 'Foto vervangen'
                  : 'Foto uploaden'
                : photo
                  ? 'Replace photo'
                  : 'Upload photo'}</button
            >
          </form>{:else}<p>
            {nl ? 'Afbeeldingsopslag is niet beschikbaar.' : 'Image storage is unavailable.'}
          </p>{/if}
        {#if photo}<img
            class="admin-single-recipe-photo"
            src={'/admin/blog/photo/' + photo.id + '?size=thumb'}
            alt={photo.alt_text}
            width="320"
            height="240"
          />
          <form
            method="POST"
            action="?/photoDetails"
            class="form-grid photo-form"
            use:enhance={saveBlog}
          >
            <input type="hidden" name="slot" value={slot.id} /><input
              type="hidden"
              name="id"
              value={data.selected.id}
            /><input type="hidden" name="version" value={data.selected.version} /><input
              type="hidden"
              name="mediaId"
              value={photo.id}
            />
            <label
              >{nl ? 'Fotobeschrijving' : 'Photo description'}<input
                name="alt"
                value={photo.alt_text}
                maxlength="500"
                required
              /></label
            ><button class="button" disabled={saving}
              >{nl ? 'Beschrijving opslaan' : 'Save description'}</button
            >
          </form>
          <form method="POST" action="?/deletePhoto" use:enhance={saveBlog}>
            <input type="hidden" name="slot" value={slot.id} /><input
              type="hidden"
              name="id"
              value={data.selected.id}
            /><input type="hidden" name="version" value={data.selected.version} /><button
              class="delete-post-button"
              disabled={saving}>{nl ? 'Foto verwijderen' : 'Delete photo'}</button
            >
          </form>
        {/if}
        {#if data.cleanup}<p role="status">
            {nl
              ? 'Foto bijgewerkt. Opslag opschonen wordt bij de volgende fotowijziging opnieuw geprobeerd.'
              : 'Photo updated. Storage cleanup will retry on the next photo change.'}
          </p>{/if}
      </section>{/each}{:else}<p class="small">
      {nl ? 'Sla het bericht op om foto’s toe te voegen.' : 'Save the post to add photos.'}
    </p>{/if}
  {#if data.selected}<form
      method="POST"
      action="?/delete"
      class="blog-delete"
      onsubmit={(e) => {
        if (!confirm(nl ? 'Bericht definitief verwijderen?' : 'Permanently delete this post?'))
          e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={data.selected.id} /><input
        type="hidden"
        name="version"
        value={data.selected.version}
      /><button class="delete-post-button" type="submit" disabled={saving}
        ><svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" /></svg
        >{nl ? 'Bericht verwijderen' : 'Delete post'}</button
      >
      <p class="delete-hint">
        {nl
          ? 'Dit verwijdert het bericht definitief. Je bevestigt dit eerst.'
          : 'This permanently deletes the post. You will be asked to confirm.'}
      </p>
    </form>{/if}
{/key}

<style>
  .blog-photo-editor {
    max-width: 760px;
    padding: 24px;
    margin-block: 24px;
  }
  .photo-form {
    grid-template-columns: 1fr;
    margin-block: 18px;
    gap: 14px;
  }

  .new-post-button,
  .delete-post-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 44px;
    padding: 10px 16px;
    border: 1px solid var(--color-forest);
    border-radius: 8px;
    font: inherit;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
  }
  .new-post-button {
    background: var(--color-forest);
    color: white;
    margin-top: 8px;
  }
  .new-post-button:hover {
    filter: brightness(0.92);
  }
  .blog-delete {
    max-width: 760px;
    margin-top: 24px;
    padding-top: 20px;
    border-top: 1px solid var(--color-line);
  }
  .delete-post-button {
    background: #fff5f5;
    color: #a32d3e;
    border-color: #ca7f8a;
  }
  .delete-post-button:hover {
    background: #fbe2e9;
  }
  .delete-post-button:disabled {
    opacity: 0.6;
    cursor: wait;
  }
  .delete-hint {
    margin-top: 8px;
    font-size: 0.85rem;
    color: var(--color-inksoft);
  }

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
