<script lang="ts">
  import { allergens, parseDietary } from '$lib/dietary';
  import type { Snippet } from 'svelte';
  let { nl, notes = null, invalid = false, error = '', expanded = false, onCollapse, includeExtra = false, compact = false, simple = false, children }: {
    nl: boolean; notes?: string | null; invalid?: boolean; error?: string; expanded?: boolean; onCollapse?: () => void; includeExtra?: boolean; compact?: boolean; simple?: boolean; children?: Snippet;
  } = $props();
  let initial = $derived(parseDietary(notes));
  let choices = $derived(allergens.filter(item => !('extra' in item) || includeExtra || initial.allergens.includes(item.id)));
</script>

<details class="full dietary-fields" class:dietary-compact={compact} open={expanded || !!notes || invalid} ontoggle={(event) => { if (!event.currentTarget.open) onCollapse?.(); }}>
  <summary>{compact ? (nl ? 'Allergieën of intoleranties' : 'Allergies or intolerances') : (nl ? 'Voedselallergieën of intoleranties (optioneel)' : 'Food allergies or intolerances (optional)')}</summary>
<fieldset aria-describedby={compact ? undefined : 'dietary-help'}>
  <legend class="sr-only">{nl ? 'Voedselallergieën of intoleranties' : 'Food allergies or intolerances'}</legend>
  {#if !compact}<p id="dietary-help" class="small">{nl
    ? 'Voor jou en iedereen die je meeneemt. Selecteer alles wat vermeden moet worden. Al het eten is vegan; kruiscontact kan toch relevant zijn.'
    : 'For you and everyone you’re bringing. Select everything that must be avoided. All food is vegan; cross-contact can still matter.'}</p>{/if}
  <input type="hidden" name="dietaryFormat" value="v1" />
  <div class="dietary-options">
    {#each choices.filter(item => !simple || !('secondary' in item) || initial.allergens.includes(item.id)) as item}
      <label><input type="checkbox" name="allergens" value={item.id} checked={initial.allergens.includes(item.id)} /><span class="allergen-icon" style={`--allergen-icon: url('${item.icon}')`} aria-hidden="true"></span>{item.id === 'gluten' ? 'Gluten' : nl ? item.nl : item.en}</label>
    {/each}
  </div>
  <label>{nl ? 'Andere allergieën, intoleranties of bereidingswensen (optioneel)' : 'Other allergies, intolerances or preparation needs (optional)'}<textarea name="dietaryPreparation" rows="2" maxlength="460" placeholder={nl ? 'Bijvoorbeeld: koriander vermijden of apart serveren.' : 'For example: avoid coriander or serve it separately.'} value={[initial.other, initial.preparation].filter(Boolean).join('\n')} aria-invalid={invalid} aria-describedby={invalid ? 'dietary-error dietary-text-help' : 'dietary-text-help'}></textarea></label>
  <p id="dietary-text-help" class="small">{simple ? (nl ? 'Voor jou en je gasten: wat vermijden? Geen namen of medische gegevens.' : 'What should we avoid for you and your guests? No names or medical details.') : (nl ? 'Noem ingrediënten of bereidingswensen, geen namen of medische gegevens.' : 'List ingredients or preparation needs, without names or medical details.')}</p>
  {#if initial.legacy}<label>{nl ? 'Eerder ingevulde informatie' : 'Previously entered information'}<textarea name="dietaryLegacy" rows="2" maxlength="2000" value={initial.legacy}></textarea></label>{/if}
  {@render children?.()}
  {#if invalid}<p id="dietary-error" class="field-error" role="alert">{error}</p>{/if}
</fieldset>
</details>
