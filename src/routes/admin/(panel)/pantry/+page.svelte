<script lang="ts">
  import Fuse from 'fuse.js';
  import {enhance} from '$app/forms';
  import {getLocaleStore} from '$lib/locale-context';
  import SearchHighlight from '$lib/components/SearchHighlight.svelte';
  import PantryIcon from '$lib/components/PantryIcon.svelte';
  import {pantryCategories,pantryCategoryLabels,pantryUnits,pantryUnitLabels,formatPantryAmount,pantryWhatsapp,type PantryItem} from '$lib/pantry';
  let {data,form}=$props();
  const locale=getLocaleStore();
  let nl=$derived($locale==='nl');
  let search=$state('');
  let saving=$state(false);
  let copied=$state(false), copyFallback=$state('');
  let copyTimer:ReturnType<typeof setTimeout>;
  import {onDestroy} from 'svelte';
  onDestroy(()=>clearTimeout(copyTimer));
  async function copyPantry() {
    const text=pantryWhatsapp(data.rows,$locale);
    try {await navigator.clipboard.writeText(text);copied=true;copyFallback='';clearTimeout(copyTimer);copyTimer=setTimeout(()=>copied=false,2500);}
    catch {copyFallback=text;}
  }
  const rows=$derived(data.rows.map(row=>({...row,title:nl?row.name_nl:row.name_en,other:nl?row.name_en:row.name_nl})));
  const index=$derived(new Fuse(rows,{keys:['title','other'],threshold:.4,ignoreLocation:true,includeMatches:true}));
  const matches=$derived(search.trim()?index.search(search.trim()).map(result=>({item:result.item,ranges:result.matches?.find(match=>match.key==='title')?.indices??[]})):rows.map(item=>({item,ranges:[] as readonly(readonly[number,number])[]})));
  const empty=$derived(rows.filter(item=>item.quantity_milli===0));
  function amount(item:PantryItem) {
    return formatPantryAmount(item,$locale);
  }
</script>

<svelte:head><title>{nl?'Voorraad':'Pantry'} — TGV</title></svelte:head>
<div class="pantry-title"><h2>{nl?'Voorraad':'Pantry'}</h2><div class="pantry-actions"><button class="pantry-copy" type="button" onclick={copyPantry} title={nl?'Hele voorraad kopiëren voor WhatsApp':'Copy full pantry for WhatsApp'} aria-label={nl?'Hele voorraad kopiëren voor WhatsApp':'Copy full pantry for WhatsApp'}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg></button><a class="button pantry-add" href="/admin/pantry?new=1#pantry-editor" title={nl?'Ingrediënt toevoegen':'Add ingredient'} aria-label={nl?'Ingrediënt toevoegen':'Add ingredient'}><svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></a></div></div>
{#if copied}<p role="status" class="copy-feedback">{nl?'Gekopieerd voor WhatsApp.':'Copied for WhatsApp.'}</p>{/if}
{#if copyFallback}<label class="copy-fallback">{nl?'Selecteer en kopieer de tekst:':'Select and copy the text:'}<textarea readonly value={copyFallback} rows="7" onclick={event=>event.currentTarget.select()}></textarea></label>{/if}
{#if empty.length}
  <section class="pantry-empty" aria-labelledby="empty-title">
    <h3 id="empty-title">{nl?'Op':'Empty'} <span>({empty.length})</span></h3>
    <div class="empty-chips">{#each empty as item}<a href={`/admin/pantry?edit=${encodeURIComponent(item.id)}#pantry-editor`}><PantryIcon category={item.category}/>{item.title}<span class="sr-only"> — {amount(item)}</span></a>{/each}</div>
  </section>
{/if}
<div class="pantry-grid">
  <section aria-label={nl?'Ingrediënten':'Ingredients'}>
    <label class="pantry-search"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input type="search" bind:value={search} maxlength="150" placeholder={nl?'Ingrediënt zoeken…':'Find ingredient…'} aria-label={nl?'Ingrediënt zoeken':'Find ingredient'}/></label>
    <p class="small muted pantry-hint">{nl?'Klik op een ingrediënt om de resterende hoeveelheid bij te werken.':'Click an ingredient to update the amount remaining.'}</p>
    {#each pantryCategories as category}
      {@const group=matches.filter(result=>result.item.category===category)}
      {#if group.length}<h3 class="category-title">{pantryCategoryLabels[category][$locale]}</h3><ul class="pantry-list">
        {#each group as {item,ranges} (item.id)}<li><a href={`/admin/pantry?edit=${encodeURIComponent(item.id)}#pantry-editor`} class:empty={item.quantity_milli===0} aria-current={data.selected?.id===item.id?'page':undefined}>
          <PantryIcon category={item.category}/><span class="ingredient-name"><SearchHighlight text={item.title} {ranges}/></span><span class="ingredient-amount" class:uncounted={item.quantity_milli===null}>{amount(item)}</span>
        </a></li>{/each}
      </ul>{/if}
    {/each}
    {#if !matches.length}<p role="status">{nl?'Geen ingrediënten gevonden.':'No ingredients found.'}</p>{/if}
  </section>
  {#if data.selected||data.adding}
    <section id="pantry-editor" class="card admin-editor">
      <div class="editor-heading"><h3>{data.selected?(nl?'Ingrediënt bewerken':'Edit ingredient'):(nl?'Ingrediënt toevoegen':'Add ingredient')}</h3><a href="/admin/pantry" aria-label={nl?'Sluiten':'Close'}>×</a></div>
      {#if form?.error}<p class="form-error" role="alert">{form.error==='conflict'?(nl?'Dit ingrediënt is gewijzigd. Herlaad en probeer opnieuw.':'This ingredient changed. Reload and try again.'):form.error==='duplicate'?(nl?'Kon niet opslaan. Controleer of deze naam al bestaat.':'Could not save. Check whether this name already exists.'):form.error==='save'?(nl?'Kon niet opslaan, probeer opnieuw.':'Could not save, try again.'):(nl?'Controleer de velden. Gebruik een positief aantal of 0; laat leeg als het nog niet geteld is.':'Check the fields. Use a positive amount or 0; leave blank if not counted yet.')}</p>
      {:else if data.saved}<p class="form-success" role="status">{nl?'Opgeslagen.':'Saved.'}</p>{/if}
      {#key `${data.selected?.id??'new'}:${data.selected?.version??0}`}
        <form method="POST" action="?/save" class="form-grid" use:enhance={()=>{saving=true;return async({update})=>{try{await update({reset:false});}finally{saving=false;}};}}>
          <input type="hidden" name="id" value={data.selected?.id??''}/><input type="hidden" name="version" value={data.selected?.version??0}/>
          <label class="full">{nl?'Nederlandse naam':'Dutch name'}<input name="nameNl" required maxlength="100" value={data.selected?.name_nl??''}/></label>
          <label class="full">{nl?'Engelse naam':'English name'}<input name="nameEn" required maxlength="100" value={data.selected?.name_en??''}/></label>
          <label class="full">{nl?'Categorie':'Category'}<select name="category" value={data.selected?.category??'spices'}>{#each pantryCategories as category}<option value={category}>{pantryCategoryLabels[category][$locale]}</option>{/each}</select></label>
          <label>{nl?'Resterend':'Remaining'}<input name="quantity" type="number" min="0" max="1000000" step="0.001" inputmode="decimal" value={data.selected?.quantity_milli==null?'':data.selected.quantity_milli/1000}/></label>
          <label>{nl?'Eenheid':'Unit'}<select name="unit" value={data.selected?.unit??'g'}>{#each pantryUnits as unit}<option value={unit}>{pantryUnitLabels[unit][$locale]}</option>{/each}</select></label>
          <label class="full">{nl?'Verpakking / opmerking (optioneel)':'Packaging / note (optional)'}<input name="notes" maxlength="100" placeholder="4 × 15 g" value={data.selected?.notes??''}/></label>
          <p class="small muted full">{nl?'0 = op. Leeg = nog niet geteld.':'0 = empty. Blank = not counted yet.'}</p>
          <button class="button full" disabled={saving}>{saving?(nl?'Opslaan…':'Saving…'):(nl?'Opslaan':'Save')}</button>
        </form>
      {/key}
    </section>
  {:else}<aside class="pantry-placeholder"><PantryIcon/><p>{nl?'Kies een ingrediënt om de voorraad te tellen of aan te passen.':'Choose an ingredient to count or update your stock.'}</p></aside>{/if}
</div>

<style>
  .pantry-title,.editor-heading {display:flex;align-items:center;justify-content:space-between;gap:12px;}
  .pantry-add {padding:10px;display:inline-flex;}
  .pantry-actions {display:flex;gap:8px;align-items:center;}
  .pantry-copy {display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;border:1px solid var(--color-line);border-radius:4px;color:var(--color-forest);cursor:pointer;}
  .copy-feedback {margin-top:10px;color:var(--color-forest);font-size:.875rem;}
  .copy-fallback {display:block;margin-top:12px;}
  .copy-fallback textarea {display:block;width:100%;margin-top:8px;}
  .pantry-empty {margin-block:18px 22px;padding:16px;background:#fbe2e9;border:1px solid #e8adbd;border-radius:8px;color:#8f2549;}
  .pantry-empty h3 {font-size:1.1rem;margin-bottom:12px;}
  .empty-chips {display:flex;flex-wrap:wrap;gap:8px;}
  .empty-chips a {display:inline-flex;align-items:center;gap:7px;padding:7px 10px;border:1px solid #dc91a7;border-radius:20px;text-decoration:none;background:#fff8fa;}
  .pantry-grid {display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:28px;margin-top:20px;align-items:start;}
  .pantry-search {display:flex;align-items:center;gap:10px;border:1px solid var(--color-line);border-radius:8px;padding:11px 12px;}
  .pantry-search input {width:100%;min-width:0;background:transparent;border:0;outline-offset:4px;}
  .pantry-hint {margin-top:8px;}
  .category-title {margin:24px 0 8px;color:var(--color-forest);font-size:1rem;}
  .pantry-list {list-style:none;padding:0;margin:0;}
  .pantry-list a {display:flex;align-items:center;gap:10px;padding:11px 8px;text-decoration:none;border-bottom:1px solid var(--color-line);border-radius:4px;}
  .pantry-list a:hover,.pantry-list a[aria-current=page] {background:var(--color-paper2);}
  .pantry-list a.empty {color:#8f2549;}
  .ingredient-name {flex:1;min-width:0;overflow-wrap:anywhere;}
  .ingredient-amount {font-weight:600;white-space:nowrap;font-size:.88rem;}
  .uncounted {font-weight:400;color:var(--color-inksoft);font-size:.75rem;}
  .pantry-placeholder {padding:30px;color:var(--color-inksoft);text-align:center;}
  .pantry-placeholder :global(svg) {width:40px;height:40px;margin:auto auto 12px;}
  #pantry-editor {scroll-margin-top:20px;}
  .editor-heading {margin-bottom:18px;}
  .editor-heading a {font-size:1.6rem;line-height:1;text-decoration:none;padding:5px;}
  @media(max-width:700px){.pantry-grid {grid-template-columns:1fr;gap:20px;}#pantry-editor {grid-row:1;}.pantry-placeholder {display:none;}}
</style>
