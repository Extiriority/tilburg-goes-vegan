<script lang="ts">
  import { onMount } from 'svelte';
  let {
    photos,
    nl,
  }: { photos: { id: string; alt_text: string; width: number; height: number }[]; nl: boolean } =
    $props();
  let index = $state(0),
    playing = $state(false),
    hovered = $state(false),
    focused = $state(false),
    visible = $state(true);
  const active = $derived(photos.length ? index % photos.length : 0);
  onMount(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    playing = !motion.matches;
    const changeMotion = () => {
      if (motion.matches) playing = false;
    };
    const changeVisibility = () => {
      visible = document.visibilityState === 'visible';
    };
    changeVisibility();
    motion.addEventListener('change', changeMotion);
    document.addEventListener('visibilitychange', changeVisibility);
    return () => {
      motion.removeEventListener('change', changeMotion);
      document.removeEventListener('visibilitychange', changeVisibility);
    };
  });
  $effect(() => {
    const count = photos.length;
    if (!playing || hovered || focused || !visible || count < 2) return;
    const timer = setInterval(() => {
      index = (index + 1) % count;
    }, 6000);
    return () => clearInterval(timer);
  });
  function move(direction: number) {
    playing = false;
    index = (active + direction + photos.length) % photos.length;
  }
</script>

<section
  class="photo-carousel"
  aria-label={nl ? 'Receptfoto’s' : 'Recipe photos'}
  onpointerenter={(event) => {
    if (event.pointerType === 'mouse') hovered = true;
  }}
  onpointerleave={() => (hovered = false)}
  onfocusin={() => (focused = true)}
  onfocusout={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) focused = false;
  }}
>
  <div class="slides" aria-live={playing ? 'off' : 'polite'}>
    {#each photos as photo, i (photo.id)}<img
        class:active={i === active}
        src={'/media/' + photo.id}
        srcset={'/media/' + photo.id + '?size=thumb 640w, /media/' + photo.id + ' 1600w'}
        sizes="(max-width:767px) 100vw, 50vw"
        alt={photo.alt_text}
        width={photo.width}
        height={photo.height}
        loading={i === 0 ? 'eager' : 'lazy'}
      />{/each}
  </div>
  {#if photos.length > 1}<div
      class="photo-controls"
      role="group"
      aria-label={nl ? 'Receptfoto’s bedienen' : 'Recipe photo controls'}
    >
      <button
        type="button"
        aria-label={nl ? 'Vorige foto' : 'Previous photo'}
        onclick={() => move(-1)}>←</button
      ><span>{active + 1} / {photos.length}</span><button
        type="button"
        aria-label={nl ? 'Volgende foto' : 'Next photo'}
        onclick={() => move(1)}>→</button
      >
      <button
        type="button"
        aria-label={playing
          ? nl
            ? 'Foto’s pauzeren'
            : 'Pause photos'
          : nl
            ? 'Foto’s afspelen'
            : 'Play photos'}
        onclick={() => {
          playing = !playing;
          if (playing) focused = false;
        }}
        ><svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
          >{#if playing}<path d="M9 5v14M15 5v14" />{:else}<path d="m8 5 11 7-11 7Z" />{/if}</svg
        ></button
      >
    </div>{/if}
</section>

<style>
  .photo-carousel {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: var(--color-paper2);
  }
  .slides {
    height: 100%;
  }
  .slides img {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.55s ease;
  }
  .slides img.active {
    opacity: 1;
    visibility: visible;
  }
  .photo-controls {
    position: absolute;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    border-radius: 999px;
    background: #fffef3ed;
    color: var(--color-forest);
    box-shadow: 0 2px 12px #0002;
  }
  .photo-controls button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 44px;
    min-height: 44px;
    border-radius: 50%;
    cursor: pointer;
  }
  .photo-controls button:hover {
    background: #e0f2e4;
  }
  .photo-controls span {
    font-size: 0.85rem;
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: reduce) {
    .slides img {
      transition: none;
    }
  }
</style>
