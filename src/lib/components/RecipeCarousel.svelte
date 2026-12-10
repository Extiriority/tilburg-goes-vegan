<script lang="ts">
  let { recipes, locale } = $props<{
    recipes: {
      slug: string;
      title: string;
      category: string;
      cover_id: string | null;
      cover_alt: string | null;
    }[];
    locale: 'nl' | 'en';
  }>();
  let track: HTMLDivElement;
  let nl = $derived(locale === 'nl');
  function move(direction: number) {
    track.scrollBy({
      left: direction * track.clientWidth,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
</script>

<div
  class="recipe-track"
  bind:this={track}
  role="region"
  aria-label={nl ? 'Recepten uit onze keuken' : 'Recipes from our kitchen'}
>
  {#each recipes as recipe}<a
      class="carousel-recipe"
      href={'/' + locale + '/recipes/' + recipe.slug}
      >{#if recipe.cover_id}<img
          src={'/media/' + recipe.cover_id + '?size=thumb'}
          alt={recipe.cover_alt ?? recipe.title}
          loading="lazy"
          width="640"
          height="480"
        />{:else}<div class="recipe-placeholder" aria-hidden="true">🥣</div>{/if}
      <div>
        <small class="recipe-course-chip" data-course={recipe.category}
          ><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            {#if recipe.category === 'starter'}<path d="M3 12h18a9 9 0 0 1-18 0ZM7 3c-2 2 2 3 0 5M12 2c-2 2 2 3 0 5M17 3c-2 2 2 3 0 5M7 21h10"/>
            {:else if recipe.category === 'main'}<path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 8V5M10 5h4M2 21h20"/>
            {:else}<path d="M6 10h12l-2 10H8ZM6 10a4 4 0 0 1 3-6 3 3 0 0 1 6 0 4 4 0 0 1 3 6M10 14v3M14 14v3"/>{/if}
          </svg
          >{recipe.category === 'starter'
            ? nl
              ? 'Voorgerecht'
              : 'Starter'
            : recipe.category === 'dessert'
              ? nl
                ? 'Nagerecht'
                : 'Dessert'
              : nl
                ? 'Hoofdgerecht'
                : 'Main'}</small
        >
        <h3>{recipe.title}</h3>
      </div></a
    >{/each}
</div>
{#if recipes.length > 1}<div class="recipe-controls">
    <button
      type="button"
      onclick={() => move(-1)}
      aria-label={nl ? 'Vorige recepten' : 'Previous recipes'}>←</button
    ><span>{nl ? 'Blader door onze keuken' : 'Explore our kitchen'}</span><button
      type="button"
      onclick={() => move(1)}
      aria-label={nl ? 'Volgende recepten' : 'Next recipes'}>→</button
    >
  </div>{/if}

<style>
  .recipe-track {
    display: flex;
    gap: 22px;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    padding: 4px 2px 18px;
    margin-top: 28px;
  }
  .carousel-recipe {
    flex: 0 0 calc((100% - 44px) / 3);
    min-width: 0;
    background: #fff;
    border: 1px solid #dedbd1;
    border-radius: 20px;
    overflow: hidden;
    text-decoration: none;
    scroll-snap-align: start;
  }
  .carousel-recipe img,
  .recipe-placeholder {
    width: 100%;
    height: auto;
    aspect-ratio: 4/3;
    object-fit: cover;
  }
  .recipe-placeholder {
    display: grid;
    place-items: center;
    font-size: 4rem;
    background: #e6efdf;
  }
  .carousel-recipe > div:last-child {
    padding: 18px;
  }
  .carousel-recipe h3 {
    margin: 8px 0 0;
  }
  .recipe-course-chip { display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0; padding: 4px 10px; border-radius: 999px; background: #e0f2e4; color: var(--color-forest); font-size: .75rem; font-weight: 700; white-space: nowrap; }
  .recipe-course-chip svg { flex-shrink: 0; }
  .recipe-course-chip[data-course=starter] { background: #fff0b3; color: #715200; }
  .recipe-course-chip[data-course=dessert] { background: #fbe2e9; color: var(--color-raspd); }
  .carousel-recipe:hover {
    box-shadow: 0 5px 20px #33563a19;
  }
  .recipe-controls {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 18px;
    margin-top: 8px;
  }
  .recipe-controls button {
    border: 1px solid #d5d5ca;
    border-radius: 50%;
    width: 44px;
    height: 44px;
  }
  .recipe-controls span {
    font-size: 0.875rem;
  }
  @media (max-width: 700px) {
    .carousel-recipe {
      flex-basis: 84%;
    }
  }
</style>
