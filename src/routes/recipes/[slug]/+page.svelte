<script lang="ts">
  import RecipePhotoCarousel from '$lib/components/RecipePhotoCarousel.svelte';
  import CookMode from '$lib/components/CookMode.svelte';
  import { allergens } from '$lib/dietary';
  import { readRecipeAllergens } from '$lib/recipe-content';
  import { scaleRecipeQuantity, validServings } from '$lib/recipe-servings';
  import { getLocaleStore } from '$lib/locale-context';
  let { data } = $props();
  const locale = getLocaleStore();
  let nl = $derived($locale === 'nl');
  let showTutorial = $state(false);
  let recipeAllergens = $derived(readRecipeAllergens(data.recipe.allergens));
  let highlightedSteps = $state<number[]>([]);
  let checkedIngredients = $state<number[]>([]),
    ingredientsOpen = $state(true),
    keepIngredientsOpen = $state(false);
  let ingredientSummary: HTMLElement;
  const allIngredientsChecked = $derived(
    data.ingredients.length > 0 && checkedIngredients.length === data.ingredients.length,
  );
  function toggleIngredient(i: number) {
    checkedIngredients = checkedIngredients.includes(i)
      ? checkedIngredients.filter((value) => value !== i)
      : [...checkedIngredients, i];
    keepIngredientsOpen = false;
  }
  function collapseIngredients() {
    ingredientsOpen = false;
    ingredientSummary?.focus();
  }
  const recipeId = $derived(data.recipe.id);
  let portions = $state<{ id: string; count: number } | null>(null);
  const baseServings = $derived(data.recipe.servings);
  const selectedServings = $derived(portions?.id === recipeId ? portions.count : baseServings);
  const adjusted = $derived(!!baseServings && selectedServings !== baseServings);
  const ingredientAmounts = $derived(
    data.ingredients.map((item) =>
      baseServings && selectedServings
        ? scaleRecipeQuantity(item.quantity, baseServings, selectedServings, $locale)
        : { quantity: item.quantity, needsReview: false },
    ),
  );
  function setServings(count: number) {
    if (validServings(count)) portions = { id: recipeId, count };
  }
  $effect(() => {
    recipeId;
    highlightedSteps = [];
    checkedIngredients = [];
    ingredientsOpen = true;
    keepIngredientsOpen = false;
  });
</script>

<main id="main" class="recipe-detail">
  <section
    class="recipe-hero"
    class:has-photos={data.photos.length > 0}
    aria-label={nl ? 'Over dit recept' : 'About this recipe'}
  >
    <header class="recipe-heading">
      <a class="recipe-desktop-back" href={`/${$locale}/recipes`}>← {nl ? 'Recepten' : 'Recipes'}</a
      >
      <div class="recipe-title-row">
        <h1 class="section-title">{data.recipe.title}</h1>
        {#if data.recipe.chef_credit}<span class="recipe-author"
            ><svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
              ><path
                d="M6 14a5 5 0 0 1-1-10 5 5 0 0 1 7-2 5 5 0 0 1 7 2 5 5 0 0 1-1 10v7H6ZM6 17h12"
              /></svg
            ><span class="sr-only">{nl ? 'Kok:' : 'Chef:'} </span>{data.recipe.chef_credit}</span
          >{/if}
      </div>
      {#if data.recipe.description}<p class="section-intro">{data.recipe.description}</p>{/if}
      <div class="recipe-meta">
        {#if data.recipe.servings !== null}<span
            ><svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              aria-hidden="true"
              ><circle cx="12" cy="7" r="3" /><path d="M5 21v-3a7 7 0 0 1 14 0v3" /></svg
            >{selectedServings}
            {nl ? 'porties' : 'servings'}</span
          >{/if}
        {#if data.recipe.total_minutes !== null}<span
            ><svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" /></svg
            ><span class="sr-only">{nl ? 'Totale tijd:' : 'Total time:'} </span>{data.recipe
              .total_minutes} min</span
          >{/if}
      </div>
      {#if recipeAllergens.length}<section
          class="recipe-allergen-summary"
          aria-label={nl ? 'Mogelijke allergenen' : 'Possible allergens'}
        >
          <p class="small">{nl ? 'Mogelijke allergenen' : 'Possible allergens'}</p>
          <ul role="list">
            {#each allergens.filter((item) => recipeAllergens.includes(item.id)) as item}<li>
                <span
                  class="allergen-icon"
                  style={`--allergen-icon: url('${item.icon}')`}
                  aria-hidden="true"
                ></span>{item.id === 'gluten' ? 'Gluten' : nl ? item.nl : item.en}
              </li>{/each}
          </ul>
        </section>{/if}
      <a class="button recipe-jump" href="#recipe-content"
        >{nl ? 'Naar het recept' : 'Jump to recipe'} <span aria-hidden="true">↓</span></a
      >
    </header>
    {#if data.photos.length}<div class="recipe-hero-photos">
        {#key recipeId}<RecipePhotoCarousel photos={data.photos} {nl} />{/key}
      </div>{/if}
  </section>
  <div id="recipe-content" class="page-width recipe-content">
    <div class="recipe-cook-toolbar"><CookMode {nl} /></div>
    <div class="recipe-content-layout">
      <details class="recipe-ingredients" bind:open={ingredientsOpen}>
        <summary class="ingredients-heading" bind:this={ingredientSummary}
          ><h2>{nl ? 'Ingrediënten' : 'Ingredients'}</h2>
          <span class="ingredient-disclosure-label"
            >{ingredientsOpen ? (nl ? 'Inklappen' : 'Collapse') : nl ? 'Tonen' : 'Show'}
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true"
              ><path d={ingredientsOpen ? 'm5 15 7-7 7 7' : 'm5 9 7 7 7-7'} /></svg
            ></span
          ></summary
        >
        <div class="ingredient-panel">
          {#if baseServings && selectedServings}
            <div class="servings-control">
              <label for="recipe-servings">{nl ? 'Porties' : 'Servings'}</label>
              <div class="servings-stepper">
                <button
                  type="button"
                  aria-label={nl ? 'Eén portie minder' : 'One fewer serving'}
                  disabled={selectedServings <= 1}
                  onclick={() => setServings(selectedServings! - 1)}>−</button
                >
                <input
                  id="recipe-servings"
                  type="number"
                  min="1"
                  max="1000"
                  step="1"
                  inputmode="numeric"
                  value={selectedServings}
                  oninput={(event) => setServings(event.currentTarget.valueAsNumber)}
                  onblur={(event) => (event.currentTarget.value = String(selectedServings))}
                />
                <button
                  type="button"
                  aria-label={nl ? 'Eén portie meer' : 'One more serving'}
                  disabled={selectedServings >= 1000}
                  onclick={() => setServings(selectedServings! + 1)}>+</button
                >
              </div>
            </div>
          {/if}
          {#if adjusted}<p class="servings-hint small muted" role="status">
              {nl
                ? `Ingrediënten omgerekend van ${baseServings} naar ${selectedServings} porties.`
                : `Ingredients scaled from ${baseServings} to ${selectedServings} servings.`}
              <button type="button" onclick={() => setServings(baseServings!)}
                >{nl ? 'Herstellen' : 'Reset'}</button
              >
            </p>{/if}
          <ul class="ingredient-checklist" role="list">
            {#each data.ingredients as ingredient, i}<li id={`ingredient-${i + 1}`}>
                <label
                  ><input
                    type="checkbox"
                    checked={checkedIngredients.includes(i)}
                    onchange={() => toggleIngredient(i)}
                  /><span>{ingredientAmounts[i].quantity} {ingredient.ingredient}</span></label
                >
                {#if ingredientAmounts[i].needsReview}<span class="quantity-review small"
                    >{nl ? 'Controleer hoeveelheid' : 'Check amount'}</span
                  >{/if}
                {#each data.notes as note, n}{#if note.targets.some((t) => t.kind === 'ingredient' && t.index === i)}
                    <a class="recipe-note-link" href={`#recipe-note-${n + 1}`}
                      >{nl ? 'Notitie' : 'Note'} {n + 1}</a
                    >{/if}{/each}
              </li>{/each}
          </ul>

          {#if allIngredientsChecked && !keepIngredientsOpen}<div
              class="ingredients-complete"
              role="status"
            >
              <p>
                {nl
                  ? 'Alles afgevinkt! Wil je de ingrediënten inklappen?'
                  : 'All checked! Collapse the ingredients?'}
              </p>
              <div>
                <button type="button" onclick={collapseIngredients}
                  >{nl ? 'Inklappen' : 'Collapse'}</button
                ><button type="button" onclick={() => (keepIngredientsOpen = true)}
                  >{nl ? 'Open houden' : 'Keep open'}</button
                >
              </div>
            </div>{/if}
        </div>
      </details>
      <section class="recipe-preparation" aria-label={nl ? 'Bereiding' : 'Preparation'}>
        {#if data.recipe.youtube_video_id}<section class="recipe-video-panel">
            <h2>{nl ? 'Videotutorial' : 'Video tutorial'}</h2>
            {#if showTutorial}<iframe
                class="recipe-tutorial"
                title={nl ? 'YouTube-recepttutorial' : 'YouTube recipe tutorial'}
                src={`https://www.youtube-nocookie.com/embed/${data.recipe.youtube_video_id}`}
                allow="fullscreen; picture-in-picture"
                referrerpolicy="strict-origin"
                allowfullscreen
              ></iframe>
            {:else}<button type="button" class="button" onclick={() => (showTutorial = true)}
                >{nl ? 'YouTube-tutorial laden' : 'Load YouTube tutorial'}</button
              >
              <p class="small muted">
                {nl
                  ? 'Bij laden maakt je browser verbinding met YouTube.'
                  : 'Loading connects your browser to YouTube.'}
              </p>{/if}
          </section>{/if}
        <h2>{nl ? 'Bereiding' : 'Preparation'}</h2>
        {#if adjusted}<p class="small muted">
            {nl
              ? `De bereidingstekst is voor de oorspronkelijke ${baseServings} porties. Controleer genoemde hoeveelheden; tijden en temperaturen worden niet omgerekend.`
              : `Instructions describe the original ${baseServings} servings. Check any amounts mentioned; times and temperatures are not scaled.`}
          </p>{/if}
        <ol class="preparation-checklist" role="list">
          {#each data.steps as step, i}<li
              id={`step-${i + 1}`}
              class:step-highlighted={highlightedSteps.includes(i)}
            >
              <button
                type="button"
                class="preparation-step"
                aria-pressed={highlightedSteps.includes(i)}
                onclick={() =>
                  (highlightedSteps = highlightedSteps.includes(i)
                    ? highlightedSteps.filter((value) => value !== i)
                    : [...highlightedSteps, i])}
              >
                <span class="step-stamp" aria-hidden="true">{i + 1}</span><span
                  ><span class="sr-only"
                    >{nl ? 'Stap' : 'Step'} {i + 1}:
                  </span>{step.instruction}</span
                >
              </button>
              {#each data.notes as note, n}{#if note.targets.some((t) => t.kind === 'step' && t.index === i)}
                  <a class="recipe-note-link" href={`#recipe-note-${n + 1}`}
                    >{nl ? 'Notitie' : 'Note'} {n + 1}</a
                  >{/if}{/each}
            </li>{/each}
        </ol>
      </section>
    </div>
    {#if data.notes.length}<section class="card recipe-notes">
        <h2>{nl ? 'Receptnotities' : 'Recipe notes'}</h2>
        <ol>
          {#each data.notes as note, n}<li id={`recipe-note-${n + 1}`}>
              {note.text}
              {#each note.targets as target}<a
                  class="recipe-note-link"
                  onclick={() => {
                    if (target.kind === 'ingredient') ingredientsOpen = true;
                  }}
                  href={`#${target.kind}-${target.index + 1}`}
                  >{target.kind === 'ingredient'
                    ? nl
                      ? 'Ingrediënt'
                      : 'Ingredient'
                    : nl
                      ? 'Stap'
                      : 'Step'}
                  {target.index + 1} ↑</a
                >
              {/each}
            </li>{/each}
        </ol>
      </section>{/if}

    {#if data.recipe.serving_grams !== null || data.recipe.calories_kcal !== null}<p
        class="small recipe-nutrition"
      >
        {nl ? 'Per portie' : 'Per serving'}: {#if data.recipe.serving_grams !== null}{data.recipe
            .serving_grams} g{/if}{#if data.recipe.serving_grams !== null && data.recipe.calories_kcal !== null}
          ·
        {/if}{#if data.recipe.calories_kcal !== null}{data.recipe.calories_kcal} kcal{/if}
      </p>{/if}
  </div>
</main>

<style>
  .recipe-title-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px 24px;
  }
  .recipe-title-row h1 {
    margin: 0;
  }
  .recipe-author {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: var(--color-forest);
    font-size: 0.9rem;
  }
  .recipe-author svg,
  .recipe-meta svg {
    flex-shrink: 0;
  }
  .recipe-heading .section-intro {
    margin-top: 18px;
    margin-bottom: 0;
  }
  .recipe-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 24px;
    margin-top: 20px;
    color: var(--color-inksoft);
    font-size: 0.9rem;
  }
  .recipe-meta > span {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }
  .ingredients-heading {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
  }
  .recipe-detail .ingredients-heading h2 {
    margin: 0;
  }
  .servings-control {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.85rem;
  }
  .servings-stepper {
    display: flex;
    align-items: center;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    overflow: hidden;
  }
  .servings-stepper button {
    width: 40px;
    min-height: 44px;
    cursor: pointer;
    color: var(--color-forest);
    font-size: 1.2rem;
  }
  .servings-stepper button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .servings-stepper input {
    width: 60px;
    min-height: 44px;
    text-align: center;
    border: 0;
    background: transparent;
    appearance: textfield;
    padding: 4px;
  }
  .servings-stepper input::-webkit-inner-spin-button {
    appearance: none;
  }
  .servings-hint {
    margin-bottom: 10px;
  }
  .servings-hint button {
    text-decoration: underline;
    cursor: pointer;
    margin-inline-start: 6px;
  }
  .quantity-review {
    color: var(--color-raspd);
  }
  .recipe-video-panel {
    margin-top: 0;
    margin-bottom: 24px;
  }
  .recipe-video-panel h2 {
    margin-top: 0;
    margin-bottom: 16px;
  }
  .recipe-detail h2 {
    margin-top: 32px;
    font-family: var(--font-display);
    font-size: 1.5rem;
    color: var(--color-forest);
  }
  .recipe-preparation > h2 {
    margin-top: 0;
  }
  .recipe-detail ul,
  .recipe-detail ol {
    padding-left: 24px;
    list-style: revert;
  }
  .recipe-detail .recipe-allergen-summary ul {
    padding-left: 0;
    list-style: none;
  }
  .recipe-detail .recipe-allergen-summary li {
    margin-top: 0;
  }
  .recipe-detail li {
    margin-top: 12px;
  }
  .recipe-detail ol li {
    white-space: pre-line;
  }
  .recipe-detail .ingredient-checklist,
  .recipe-detail .preparation-checklist {
    list-style: none;
    padding-left: 0;
  }
  .ingredient-checklist li {
    border-radius: 8px;
  }
  .recipe-detail .ingredient-checklist li {
    margin-top: 0;
  }
  .ingredient-checklist li {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 6px;
  }
  .ingredient-checklist label {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding: 4px 0 4px 10px;
    cursor: pointer;
  }
  .ingredient-checklist input {
    flex: 0 0 22px;
    width: 22px;
    height: 22px;
    accent-color: var(--color-forest);
    cursor: pointer;
  }
  .ingredient-checklist input:checked + span {
    text-decoration: line-through;
    color: var(--color-inksoft);
  }
  .ingredient-checklist .recipe-note-link {
    display: inline-block;
    margin: 0;
  }
  .recipe-detail .preparation-checklist li {
    border-radius: 10px;
    margin-top: 4px;
  }
  .preparation-checklist li:nth-child(even) {
    background: #e4eddd;
  }
  .preparation-step {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    text-align: left;
    width: 100%;
    min-height: 44px;
    padding: 8px 10px;
    background: transparent;
    border: 0;
    border-radius: 10px;
    color: inherit;
    cursor: pointer;
  }
  .preparation-step > span:last-child {
    white-space: pre-line;
  }
  .step-stamp {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 30px;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: var(--color-forest);
    color: white;
    font-family: var(--font-display);
    font-weight: 600;
    font-size: 0.9rem;
    box-shadow: inset 0 0 0 2px #ffffff40;
  }
  .preparation-checklist li.step-highlighted {
    background: #fff0b3;
  }
  .preparation-checklist .recipe-note-link {
    display: inline-block;
    margin: 0 12px 8px 54px;
  }
  @media (hover: hover) {
    .ingredient-checklist li:hover {
      background: #e0f2e4;
    }
    .preparation-step:hover {
      background: #f6eaae80;
    }
  }
  .recipe-detail .recipe-notes {
    border-radius: 16px;
  }
  .recipe-detail .recipe-notes h2 {
    margin-top: 0;
  }
  .recipe-nutrition {
    margin-top: 32px;
    padding-top: 20px;
    border-top: 1px solid var(--color-line);
    color: var(--color-inksoft);
  }

  .recipe-detail {
    max-width: none;
  }
  .recipe-hero {
    display: grid;
    grid-template-columns: 1fr;
    min-width: 0;
  }
  .recipe-hero.has-photos {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    min-height: calc(100svh - 76px);
  }
  .recipe-hero .recipe-heading {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 0;
    min-width: 0;
    padding: clamp(28px, 5vw, 88px);
  }
  .recipe-hero:not(.has-photos) .recipe-heading {
    width: 100%;
    max-width: 1000px;
    margin-inline: auto;
  }
  .recipe-desktop-back {
    display: inline-flex;
    min-height: 44px;
    align-items: center;
    margin-bottom: 20px;
  }
  .recipe-hero-photos {
    min-width: 0;
    min-height: 420px;
    position: relative;
  }
  .recipe-jump {
    display: inline-flex;
    align-items: center;
    gap: 16px;
    margin-top: 28px;
  }
  .recipe-content {
    max-width: 1440px;
    padding-block: 36px 72px;
    scroll-margin-top: 96px;
  }
  .recipe-cook-toolbar {
    margin-bottom: 28px;
  }
  .recipe-cook-toolbar :global(.cook-mode) {
    margin: 0;
  }
  .recipe-content-layout {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: clamp(28px, 5vw, 72px);
    align-items: start;
  }
  .recipe-ingredients,
  .recipe-preparation {
    min-width: 0;
  }
  .ingredients-heading {
    cursor: pointer;
    list-style: none;
    padding-block: 4px 12px;
    border-bottom: 1px solid var(--color-line);
  }
  .ingredients-heading::-webkit-details-marker {
    display: none;
  }
  .ingredient-disclosure-label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--color-forest);
    font-size: 0.85rem;
  }
  .ingredient-panel .servings-control {
    margin-block: 16px;
    justify-content: flex-start;
  }
  .ingredients-complete {
    margin-top: 16px;
    padding: 14px 16px;
    border-radius: 10px;
    background: #e0f2e4;
    color: var(--color-forest);
    font-size: 0.9rem;
  }
  .ingredients-complete p {
    margin: 0 0 8px;
  }
  .ingredients-complete > div {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  .ingredients-complete button {
    padding: 6px 10px;
    min-height: 40px;
    border: 1px solid #b7d9bf;
    border-radius: 8px;
    cursor: pointer;
    background: white;
  }
  .recipe-notes {
    margin-top: 32px;
  }
  @media (max-width: 767px) {
    .recipe-hero.has-photos {
      grid-template-columns: 1fr;
      min-height: 0;
    }
    .recipe-hero .recipe-heading {
      order: 1;
      padding: 24px 20px;
    }
    .recipe-hero-photos {
      order: 0;
      min-height: 0;
      aspect-ratio: 4/3;
      width: 100%;
    }
    .recipe-desktop-back {
      display: none;
    }
    .recipe-content {
      padding-block: 24px 56px;
      scroll-margin-top: 72px;
    }
    .recipe-content-layout {
      grid-template-columns: 1fr;
      gap: 28px;
    }
    .recipe-jump {
      margin-top: 20px;
    }
  }
</style>
