<script lang="ts">
  import { untrack } from 'svelte';
  import { readBlogBlocks, type BlogBlock } from '$lib/blog-content';
  let {
    value,
    body,
    nl,
    saved = false,
    photos = [],
  } = $props<{
    value?: string | null;
    body: string;
    nl: boolean;
    saved?: boolean;
    photos?: { slot: string; id: string; alt_text: string }[];
  }>();
  let blocks = $state<BlogBlock[]>(untrack(() => readBlogBlocks(value, body)));
  function add(type: 'text' | 'photo') {
    blocks = [
      ...blocks,
      type === 'text'
        ? { id: crypto.randomUUID(), type, text: '' }
        : { id: crypto.randomUUID(), type, caption: '' },
    ];
  }
  function move(index: number, direction: number) {
    const next = [...blocks];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    blocks = next;
  }
</script>

<fieldset class="blocks-editor">
  <legend>{nl ? 'Inhoud: tekst en foto’s' : 'Content: text and photos'}</legend>
  <p class="small muted">
    {nl
      ? 'Voeg blokken toe en zet ze in de gewenste volgorde. Sla nieuwe fotoblokken op; upload daarna hun foto hieronder.'
      : 'Add blocks and arrange them. Save new photo blocks, then upload their photos below.'}
  </p>
  <input type="hidden" name="blocks" value={JSON.stringify(blocks)} />
  {#each blocks as block, i (block.id)}
    <section class="content-block">
      <header>
        <strong>{i + 1}. {block.type === 'text' ? (nl ? 'Tekst' : 'Text') : 'Foto'}</strong>
        <div class="block-actions">
          <button
            type="button"
            disabled={i === 0}
            onclick={() => move(i, -1)}
            aria-label={nl ? 'Blok omhoog' : 'Move block up'}>↑</button
          >
          <button
            type="button"
            disabled={i === blocks.length - 1}
            onclick={() => move(i, 1)}
            aria-label={nl ? 'Blok omlaag' : 'Move block down'}>↓</button
          >
          <button
            type="button"
            class="remove"
            onclick={() => (blocks = blocks.filter((b) => b.id !== block.id))}
            >{nl ? 'Verwijderen' : 'Remove'}</button
          >
        </div>
      </header>
      {#if block.type === 'text'}<label
          >{nl ? 'Tekst' : 'Text'}<textarea
            bind:value={block.text}
            rows="6"
            maxlength="10000"
            required></textarea></label
        >
      {:else}
        {@const photo = photos.find(
          (p: { slot: string; id: string; alt_text: string }) => p.slot === block.id,
        )}
        {#if photo}<img
            src={'/admin/blog/photo/' + photo.id + '?size=thumb'}
            alt={photo.alt_text}
            width="320"
            height="240"
          />{/if}
        <label
          >{nl ? 'Bijschrift (optioneel)' : 'Caption (optional)'}<input
            bind:value={block.caption}
            maxlength="500"
          /></label
        >
        {#if saved && value?.includes(block.id)}<a href={'#photo-' + block.id}
            >{nl ? 'Foto uploaden of aanpassen ↓' : 'Upload or edit photo ↓'}</a
          >
        {:else}<p class="small">
            {nl
              ? 'Sla eerst op om hier een foto te uploaden.'
              : 'Save first to upload a photo here.'}
          </p>{/if}
      {/if}
    </section>
  {/each}
  <div class="add-blocks">
    <button type="button" onclick={() => add('text')} disabled={blocks.length >= 40}
      >+ {nl ? 'Tekst' : 'Text'}</button
    ><button type="button" onclick={() => add('photo')} disabled={blocks.length >= 40}
      >+ {nl ? 'Foto' : 'Photo'}</button
    >
  </div>
</fieldset>

<style>
  .blocks-editor {
    border: 0;
    padding: 0;
    min-width: 0;
  }
  legend {
    font-weight: 600;
    margin-bottom: 8px;
  }
  .content-block {
    padding: 18px;
    border: 1px solid var(--color-line);
    border-radius: 12px;
    margin-block: 14px;
    background: var(--color-paper);
  }
  header,
  .block-actions,
  .add-blocks {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  header {
    justify-content: space-between;
    margin-bottom: 12px;
  }
  button {
    min-height: 40px;
    padding: 6px 12px;
    border: 1px solid var(--color-line);
    border-radius: 8px;
    background: white;
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .remove {
    color: #a32d3e;
  }
  label {
    display: grid;
    gap: 6px;
  }
  textarea,
  input {
    width: 100%;
    padding: 11px 13px;
    border: 1px solid #b8b9af;
    border-radius: 5px;
    background: white;
  }
  textarea {
    resize: vertical;
  }
  img {
    width: 100%;
    max-width: 320px;
    height: auto;
    border-radius: 8px;
    margin-bottom: 12px;
  }
  a {
    display: inline-block;
    margin-top: 10px;
  }
</style>
