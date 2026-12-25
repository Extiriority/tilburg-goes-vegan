<script lang="ts">
  import GatheringDateTime from '$lib/components/GatheringDateTime.svelte';
  import PaymentPreview from '$lib/components/PaymentPreview.svelte';
  import PaymentReviewPanel from '$lib/components/PaymentReviewPanel.svelte';
  import { goto } from '$app/navigation';
  import { navigating } from '$app/state';
  import { getLocaleStore } from '$lib/locale-context';
  import AdminPersonControls from '$lib/components/AdminPersonControls.svelte';
  import GatheringEditor from '$lib/components/GatheringEditor.svelte';
  import { allergens } from '$lib/dietary';
  import DietaryFields from '$lib/components/DietaryFields.svelte';
  import { enhance } from '$app/forms';
  import { tick,onMount } from 'svelte';
  import {slide} from 'svelte/transition';
  let motionDuration=$state(180);
  onMount(()=>{motionDuration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:180;});
  import type { SubmitFunction } from '@sveltejs/kit';
  let matchedReferences=$state<string[]>([]);
  let { data, form } = $props();
  let paymentPreview = $state<{ open: () => void }>();
  let budgetCopyStatus = $state('');
  $effect(() => {
    if (!budgetCopyStatus) return;
    const timer = setTimeout(() => { budgetCopyStatus = ''; }, 3000);
    return () => clearTimeout(timer);
  });
  async function copyBudget(budget: { starter: number; main: number; dessert: number }) {
    const currency = new Intl.NumberFormat(nl ? 'nl-NL' : 'en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
    const message = nl
      ? `Het budget per gang is ${currency.format(budget.starter)} voor het voorgerecht, ${currency.format(budget.main)} voor het hoofdgerecht en ${currency.format(budget.dessert)} voor het nagerecht.`
      : `The budget per course is ${currency.format(budget.starter)} for the starter, ${currency.format(budget.main)} for the main and ${currency.format(budget.dessert)} for dessert.`;
    const reportedAllergens = allergens
      .filter(item => data.dietaryAllergens.includes(item.id))
      .map(item => nl ? item.nl : item.en);
    const dietaryDetails = data.dietaryNotes.map(note => note.trim()).filter(Boolean);
    const lines = [message];
    if (reportedAllergens.length) {
      lines.push(`${nl ? 'Allergieën/intoleranties' : 'Allergies/intolerances'}: ${reportedAllergens.join(', ')}.`);
    }
    if (dietaryDetails.length) {
      lines.push(`${nl ? 'Dieetdetails' : 'Dietary details'}: ${dietaryDetails.join('; ')}`);
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n\n'));
      budgetCopyStatus = nl ? 'Budget gekopieerd.' : 'Budget copied.';
    } catch {
      budgetCopyStatus = nl ? 'Kopiëren mislukt. Probeer opnieuw.' : 'Could not copy. Try again.';
    }
  }
  const locale = getLocaleStore();
  let creatingGathering = $state(false);
  let editingGathering = $state(false);
  let financeOpen = $state(false);
  const financeEventId = $derived(data.selected?.id);
  const financeStartsAt = $derived(data.selected?.starts_at);
  function rememberFinance(open: boolean) {
    financeOpen = open;
    try { sessionStorage.setItem(`tgv-finance:${financeEventId}`, String(open)); } catch { /* Storage is optional. */ }
  }
  $effect(() => {
    const startsAt = financeStartsAt;
    const eventId = financeEventId;
    if (!startsAt) { financeOpen = false; return; }
    const opensAt = startsAt - 60 * 60 * 1000;
    let automaticallyOpened = Date.now() >= opensAt;
    let remembered: string | null = null;
    try { remembered = sessionStorage.getItem(`tgv-finance:${eventId}`); } catch { /* Storage is optional. */ }
    financeOpen = remembered === null ? automaticallyOpened : remembered === 'true';
    const timer = setInterval(() => {
      if (!automaticallyOpened && Date.now() >= opensAt) {
        automaticallyOpened = true;
        rememberFinance(true);
      }
    }, 1000);
    return () => clearInterval(timer);
  });
  let savedToast = $state(false);
  $effect(() => {
    if (!form?.saved && !form?.deleted) { savedToast = false; return; }
    savedToast = true;
    const timer = setTimeout(() => { savedToast = false; }, 3000);
    return () => clearTimeout(timer);
  });
  $effect(() => {
    data.selected?.id;
    editingGathering = false;
  });
  let editingPerson = $state<string | null>(null);
  let addPersonOpen = $state(false);
  let editingDietary = $state(false);
  let addingPerson = $state(false);
  let addSubmission = $state<string | null>(null);
  const addPerson: SubmitFunction = ({ formElement, cancel }) => {
    if (addingPerson) { cancel(); return; }
    addingPerson = true;
    return async ({ result, update }) => {
      try {
        await update({ reset: false });
        if (result.type === 'success') {
          const name = formElement.elements.namedItem('fullName') as HTMLInputElement;
          const guests = formElement.elements.namedItem('extraGuests') as HTMLInputElement;
          name.value = '';
          guests.value = '0';
          addSubmission = crypto.randomUUID();
          await tick();
          name.focus();
        }
      } finally { addingPerson = false; }
    };
  };
  let nl = $derived($locale === 'nl');
  let costDrafts = $state<Record<string, { event: string; cents: number; saving: boolean }>>({});
  function previewCost(id: string, cents: number | null, saving: boolean) {
    if (cents === null) {
      const { [id]: removed, ...remaining } = costDrafts;
      costDrafts = remaining;
    } else {
      costDrafts = { ...costDrafts, [id]: { event: data.selected?.id ?? '', cents, saving } };
    }
  }
  let activeDrafts = $derived(data.people.filter(person => costDrafts[person.id]?.event === data.selected?.id));
  let savingCost = $derived(activeDrafts.some(person => costDrafts[person.id].saving));
  let costDelta = $derived(activeDrafts.reduce((sum, person) => sum + costDrafts[person.id].cents - person.chef_cost_cents, 0));
  let finance = $derived({ ...data.finance,
    costs: data.finance.costs + costDelta,
    outstanding: data.finance.outstanding + costDelta,
    balance: data.finance.balance - costDelta,
  });
  let date = $derived(
    new Intl.DateTimeFormat(nl ? 'nl-NL' : 'en-GB', {
      timeZone: 'Europe/Amsterdam',
      dateStyle: 'full',
    }),
  );
  let gatheringDate = $derived(new Intl.DateTimeFormat(nl ? 'nl-NL' : 'en-GB', {
    timeZone: 'Europe/Amsterdam', weekday: 'long', day: 'numeric', month: 'short',
  }));
  function shortAddress(address: string) {
    return address.replace(/\b\d{4}\s?[A-Z]{2}\b\s*/gi, '').replace(/,\s*,/g, ',').trim();
  }
  let money = $derived(
    new Intl.NumberFormat(nl ? 'nl-NL' : 'en-GB', { style: 'currency', currency: 'EUR' }),
  );
  const labels: Record<string, [string, string]> = {
    confirmed: ['Bevestigd', 'Confirmed'],
    waiting_list: ['Wachtlijst', 'Waiting list'],
    undecided: ['Nog niet zeker', 'Undecided'],
    no_show: ['Niet verschenen', 'No-show'],
    cancelled: ['Geannuleerd', 'Cancelled'],
  };
  const roles: Record<string, [string, string]> = {
    guest: ['Gast', 'Guest'],
    chef: ['Chef', 'Chef'],
    helper_chef: ['Hulpchef', 'Helper chef'],
  };
</script>

<h2 class="admin-gathering-title">
  {nl ? 'Bijeenkomsten & deelnemers' : 'Gatherings & participants'}
</h2>
<div class="admin-save-announcement" role="status" aria-live="polite" aria-atomic="true">
  {#if savingCost}<p class="admin-save-toast admin-save-toast-pending">{nl ? 'Opslaan…' : 'Saving…'}</p>
  {:else if savedToast}{#key form}<p class="admin-save-toast">{form?.deleted ? (nl ? 'Deelnemer verwijderd.' : 'Participant deleted.') : (nl ? 'Opgeslagen.' : 'Saved.')}</p>{/key}{/if}
</div>
{#if form?.message}<p class="form-error" role="alert">{form.message}</p>{/if}
<div class="admin-gathering-toolbar">
  <form method="GET" action="/admin/events" class="admin-filters">
    <label
      ><span>{nl ? 'Bijeenkomst' : 'Gathering'}</span><select
        name="event"
        value={data.selected?.id}
        onchange={(event) =>
          goto('/admin/events?event=' + encodeURIComponent(event.currentTarget.value), {
            keepFocus: true,
            noScroll: true,
          })}
      >
        {#each data.rows as row}<option value={row.id}
            >{date.format(row.starts_at)} · {row.venue}{row.status === 'cancelled'
              ? ' · ' + labels.cancelled[nl ? 0 : 1]
              : ''}{data.adminOnlyIds.includes(row.id) ? (nl ? ' · Alleen beheer' : ' · Admin only') : ''}</option
          >{/each}
      </select></label
    ><noscript><button class="button">{nl ? 'Tonen' : 'Show'}</button></noscript>
  </form>
  <button
    type="button"
    class="button admin-add-gathering"
    aria-label={nl ? 'Unieke bijeenkomst toevoegen' : 'Add a unique gathering'}
    title={nl ? 'Unieke bijeenkomst toevoegen' : 'Add a unique gathering'}
    aria-expanded={creatingGathering}
    aria-controls="create-gathering"
    onclick={() => (creatingGathering = !creatingGathering)}
    ><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9M16 1v4M8 1v4M3 9h18M19 16v6M16 19h6"/></svg></button
  >
</div>
<p class="sr-only" role="status">
  {navigating.to ? (nl ? 'Bijeenkomst laden…' : 'Loading gathering…') : ''}
</p>
<section
  id="create-gathering"
  class="card admin-new-gathering"
  hidden={!creatingGathering}
  aria-label={nl ? 'Unieke bijeenkomst toevoegen' : 'Add a unique gathering'}
>
  <form method="POST" action="?/create" class="form-grid admin-editor">
    <input type="hidden" name="id" value={data.gatheringSubmission} />
    <GatheringDateTime name="starts" label={nl ? 'Start diner' : 'Dinner starts'} {nl} />
    <GatheringDateTime name="ends" label={nl ? 'Einde diner' : 'Dinner ends'} {nl} defaultTime="22:00" />
    <label
      >{nl ? 'Locatie' : 'Venue'}<input
        name="venue"
        value={data.selected?.venue ?? ''}
        maxlength="160"
        required
      /></label
    >
    <label
      >{nl ? 'Adres' : 'Address'}<input
        name="address"
        value={data.selected?.address ?? ''}
        maxlength="500"
        required
      /></label
    >
    <label
      >{nl ? 'Capaciteit' : 'Capacity'}<input
        name="capacity"
        type="number"
        value="30"
        min="1"
        max="1000"
        required
      /></label
    >
    <label class="full"
      >{nl ? 'Beschrijving' : 'Description'}<textarea name="description" maxlength="4000" rows="3"
      ></textarea></label
    >
    <p class="small full">
      {nl
        ? 'Eenmalig. Aanmelden sluit op zaterdag om 16:00 vóór het diner.'
        : 'One-off gathering. Registration closes Saturday at 16:00 before dinner.'}
    </p>
    <button class="button">{nl ? 'Bijeenkomst toevoegen' : 'Create gathering'}</button>
  </form>
</section>
{#if data.selected}
  {@const gathering = data.selected}
  <div class="admin-gathering-workspace" aria-busy={!!navigating.to}>
    <section class="card admin-gathering-card" aria-labelledby="selected-gathering">
      <div class="admin-gathering-heading">
        <div class="admin-gathering-heading-text">
        <h3 id="selected-gathering">{gatheringDate.format(gathering.starts_at)}</h3>
        <p class="admin-gathering-venue">{gathering.venue} · {shortAddress(gathering.address)}</p>
        {#if data.paymentReview && gathering.payment_pilot}<a class="small" href={`/${nl?'nl':'en'}/r/${gathering.occurrence_key}`}>{nl?'Aanmeldlink voor dit diner':'Signup link for this dinner'} ↗</a>{/if}
        </div>
        <button type="button" class="admin-edit-gathering" aria-label={nl ? 'Bijeenkomst bewerken' : 'Edit gathering'} title={nl ? 'Bijeenkomst bewerken' : 'Edit gathering'} aria-expanded={editingGathering} aria-controls="edit-gathering" onclick={() => editingGathering = !editingGathering}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 3 5 5-12 12-6 1 1-6Z M14 5l5 5"/></svg>
        </button>
      </div>
      {#if gathering.description}<p>{gathering.description}</p>{/if}
      <ul
        class="gathering-count-chips"
        aria-label={nl ? 'Deelnemers en gangbudgetten' : 'Participants and course budgets'}
      >
        <li><button type="button" class="gathering-count-chip count-primary" onclick={() => paymentPreview?.open()} aria-haspopup="dialog" aria-label={nl ? `${gathering.confirmed} van ${gathering.capacity} plaatsen bezet. Betaalverzoek voor extra gasten openen` : `${gathering.confirmed} of ${gathering.capacity} seats filled. Open walk-in payment request`}>
          <strong aria-hidden="true">{gathering.confirmed}<span> / {gathering.capacity}</span></strong>
        </button></li>
        <li><button type="button" onclick={() => copyBudget(gathering.budget)}
          class="gathering-count-chip course-budget-chip"
          aria-label={nl
            ? `Budget: voorgerecht €${gathering.budget.starter}, hoofdgerecht €${gathering.budget.main}, nagerecht €${gathering.budget.dessert}. Kopiëren voor WhatsApp`
            : `Budget: starter €${gathering.budget.starter}, main €${gathering.budget.main}, dessert €${gathering.budget.dessert}. Copy for WhatsApp`}
          title={nl ? 'Budget kopiëren voor WhatsApp' : 'Copy budget for WhatsApp'}
        >
          <span aria-hidden="true"
            ><strong
              >€{gathering.budget.starter} / €{gathering.budget.main} / €{gathering.budget
                .dessert}</strong
            ></span
          >
        </button></li>
        {#each allergens.filter(item => data.dietaryAllergens.includes(item.id)) as item}<li class="gathering-dietary-control"><button type="button" class="gathering-count-chip admin-allergy-badge dietary-edit-chip" aria-expanded={editingDietary} aria-controls="gathering-dietary-editor" onclick={() => editingDietary = !editingDietary}><span class="allergen-icon" style={`--allergen-icon: url('${item.icon}')`} aria-hidden="true"></span><span class="gathering-chip-text">{item.id === 'gluten' ? 'Gluten' : nl ? item.nl : item.en}</span></button></li>{/each}
        {#if data.dietaryNotes.length}<li class="gathering-dietary-control"><button type="button" class="gathering-count-chip admin-allergy-badge dietary-edit-chip" aria-expanded={editingDietary} aria-controls="gathering-dietary-editor" onclick={() => editingDietary = !editingDietary}>{nl ? 'Overige dieetdetails' : 'Other dietary details'}</button></li>{/if}
        {#if !data.dietaryAllergens.length && !data.dietaryNotes.length}<li class="gathering-dietary-control"><button
          type="button" class="gathering-count-chip dietary-edit-chip"
          title={nl ? 'Geen allergenen gemeld' : 'No allergens reported'}
          class:admin-allergy-badge={!!data.dietaryAllergens.length || !!data.dietaryNotes.length}
          aria-expanded={editingDietary} aria-controls="gathering-dietary-editor"
          onclick={() => editingDietary = !editingDietary}>
          <svg class="dietary-none-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 16c-1-6 2-9 8-9 0 6-3 9-8 9ZM8 16l7-8M5.6 5.6l12.8 12.8"/></svg>
          <span class="dietary-chip-short" aria-hidden="true">{nl ? 'Geen melding' : 'No report'}</span><span class="dietary-chip-full">{nl ? 'Geen allergenen gemeld' : 'No allergens reported'}</span>
        </button></li>{/if}
      </ul>
      {#if editingDietary}<form id="gathering-dietary-editor" class="form-grid" method="POST" action={`?event=${encodeURIComponent(gathering.id)}&/dietary`} use:enhance>
        <input type="hidden" name="eventId" value={gathering.id} /><input type="hidden" name="version" value={data.manualDietary.version} />
        <DietaryFields {nl} notes={data.manualDietary.notes} expanded includeExtra compact onCollapse={() => editingDietary = false} />
        <label class="consent full"><input type="checkbox" name="dietaryConsent" required checked={!!data.manualDietary.notes} /><span>{nl ? 'De betrokkenen hebben ingestemd dat deze informatie wordt gebruikt om dit diner te organiseren.' : 'The people concerned agreed to this information being used to organize this dinner.'}</span></label>
        <button class="button">{nl ? 'Opslaan' : 'Save'}</button>
      </form>{/if}
      {#if data.dietaryNotes.length}<details id="gathering-dietary">
        <summary>{nl ? 'Dieet- en allergie-informatie' : 'Dietary and allergy information'}</summary>
        <ul>{#each data.dietaryNotes as note}<li>{note}</li>{/each}</ul>
      </details>{/if}
      <button type="button" class="admin-finance-toggle" aria-label={nl ? 'Financieel overzicht' : 'Financial summary'} aria-expanded={financeOpen} aria-controls="gathering-finance" onclick={() => rememberFinance(!financeOpen)}>
        <span></span><svg width="32" height="16" viewBox="0 0 32 16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={financeOpen ? 'M3 13 16 3 29 13' : 'M3 3 16 13 29 3'}/></svg><span></span>
      </button>
      <section
        id="gathering-finance"
        hidden={!financeOpen}
        class="admin-balance-panel"
        aria-label={nl ? 'Werkelijke inkomsten en kosten' : 'Actual income and costs'}
      >
        <dl>
          <div>
            <dt>{nl ? 'Ontvangen' : 'Received'}</dt>
            <dd>{money.format(finance.received / 100)}</dd>
          </div>
          <div>
            <dt>{nl ? 'Chefkosten' : 'Chef costs'}</dt>
            <dd>{money.format(finance.costs / 100)}</dd>
          </div>
          <div class:admin-reimbursement-due={finance.outstanding > 0}>
            <dt>
              {finance.outstanding < 0
                ? nl
                  ? 'Te veel vergoed'
                  : 'Over-reimbursed'
                : nl
                  ? 'Nog te vergoeden'
                  : 'To reimburse'}
            </dt>
            <dd>{money.format(Math.abs(finance.outstanding) / 100)}</dd>
          </div>
          <div class="admin-final-balance" class:negative={finance.balance < 0}>
            <dt>{nl ? 'Saldo na kosten' : 'Balance after costs'}</dt>
            <dd>{money.format(finance.balance / 100)}</dd>
          </div>
        </dl>
        {#if activeDrafts.length && !savingCost}<p class="small" role="status">{nl ? 'Voorbeeld — verlaat het kostenveld om op te slaan.' : 'Preview — leave the cost field to save.'}</p>{/if}

        {#if data.finance.missing}<p class="small form-notice">
            {nl
              ? `Voorlopig: bij ${data.finance.missing} chef(s) ontbreken de werkelijke kosten.`
              : `Provisional: actual costs are missing for ${data.finance.missing} chef(s).`}
          </p>{/if}
      </section>
      {#if gathering.status === 'cancelled'}<p class="form-error">
          {labels.cancelled[nl ? 0 : 1]}
        </p>{/if}
      <div id="edit-gathering" hidden={!editingGathering}>
        <div class="admin-editor"><GatheringEditor row={gathering} {nl} /></div>
      </div>
    </section>
    <div class="admin-participants-column">
      {#each [
        {status:'main', people:data.people.filter(person => person.status === 'confirmed')},
        {status:'other', people:data.people.filter(person => person.status !== 'confirmed').sort((a,b) => ['waiting_list','undecided','no_show','cancelled'].indexOf(a.status)-['waiting_list','undecided','no_show','cancelled'].indexOf(b.status))}
      ].filter(group => group.status === 'main' || group.people.length) as group (group.status)}
    <section class="card admin-participants-panel" class:admin-other-registrations={group.status === 'other'} aria-labelledby={group.status === 'main' ? 'gathering-participants' : 'other-registrations'}>
      <h3 id={group.status === 'main' ? 'gathering-participants' : 'other-registrations'}>
        {group.status === 'main' ? (nl ? 'Deelnemers & betalingen' : 'Participants & payments') : (nl ? 'Overige aanmeldingen' : 'Other registrations')}
        ({group.status === 'main' ? data.selected.confirmed : Object.entries(data.counts).reduce((sum,[status,count]) => sum + (status === 'confirmed' ? 0 : count),0)})
      </h3>

      {#if group.status==='main'}  {#if data.paymentReview}
    {#key gathering.id}
      <PaymentReviewPanel bind:matchedReferences exportUrl={data.paymentReview.exportUrl} bookings={data.paymentReview.bookings} event={data.paymentReview.event} now={data.now}
        feedback={form?.paymentEventId===gathering.id?{paymentError:typeof form.paymentError==='string'?form.paymentError:undefined,paymentApproved:typeof form.paymentApproved==='number'?form.paymentApproved:undefined,paymentReviewed:typeof form.paymentReviewed==='number'?form.paymentReviewed:undefined,paymentUndone:typeof form.paymentUndone==='number'?form.paymentUndone:undefined}:null}/>
    {/key}
  {/if}
{/if}
      {#if group.status === 'main' && gathering.status === 'scheduled' && gathering.ends_at > data.now}
        <details class="admin-new-gathering" bind:open={addPersonOpen}
          ontoggle={(event) => { if (event.currentTarget.open) editingPerson = null; }}>
          <summary title={nl ? 'Persoon toevoegen' : 'Add person'}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M19 8v6M16 11h6"/></svg>
            <span class="sr-only">{nl ? 'Persoon toevoegen' : 'Add person'}</span>
          </summary>
          <form
            method="POST"
            action={`?event=${encodeURIComponent(gathering.id)}&/addPerson`}
            class="form-grid admin-editor"
            use:enhance={addPerson}
            aria-busy={addingPerson}
          >
            <input type="hidden" name="id" value={addSubmission ?? data.submission} /><input
              type="hidden"
              name="eventId"
              value={gathering.id}
            />
            <div class="full admin-role-guests admin-add-name-guests">
              <label>{nl ? 'Naam' : 'Name'}<input name="fullName" maxlength="160" required /></label>
              <label>{nl ? 'Extra gasten' : 'Extra guests'}<input type="number" name="extraGuests" min="0" max="99" value="0" required /></label>
            </div>
            <div class="full admin-role-guests">
              <label>{nl ? 'Rol' : 'Role'}<select name="role">{#each Object.entries(roles) as [value,label]}<option {value}>{label[nl ? 0 : 1]}</option>{/each}</select></label>
              <label>{nl ? 'Via' : 'Source'}<select name="source"><option value="whatsapp">WhatsApp</option><option value="unannounced">{nl ? 'Onaangekondigd' : 'Unannounced'}</option></select></label>
            </div>
            <button class="button" disabled={addingPerson}>{addingPerson ? (nl ? 'Toevoegen…' : 'Adding…') : (nl ? 'Persoon toevoegen' : 'Add person')}</button>
          </form>
        </details>
      {/if}
      <ul class="admin-list admin-people">
        {#each group.people as person, index (person.id)}<li
            class="card"
            class:person-expanded={editingPerson===person.id}
            class:bank-match={!!person.payment && matchedReferences.includes(person.payment.reference)}
            class:admin-last-chef={group.status === 'main' && person.role === 'chef' && group.people[index + 1]?.role !== 'chef'}
          >
            <div class="admin-person-header">
              <button
                type="button"
                class="admin-person-toggle"
                aria-expanded={editingPerson === person.id}
                aria-controls={`person-editor-${person.id}`}
                onclick={() => {
                  addPersonOpen = false;
                  editingPerson = editingPerson === person.id ? null : person.id;
                }}
              >
                <span class="person-expand-icon" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 10h12"/>{#if editingPerson!==person.id}<path d="M10 4v12"/>{/if}</svg></span><strong
                  >{person.full_name || (nl?'Naam niet opgegeven':'Name not provided')}{person.extra_guests
                    ? ` + ${person.extra_guests}`
                    : ''}</strong
                ><span class="admin-person-role"
                  >{roles[person.role]?.[nl ? 0 : 1]}{#if person.payment}<span class="role-amount">€{person.payment.expectedCents/100}</span>{/if}{person.walk_in
                    ? (person.source === 'whatsapp' ? '' : ' · ' + (person.source === 'unannounced' ? (nl ? 'Onaangekondigd' : 'Unannounced') : (nl ? 'Handmatig toegevoegd' : 'Added by organizer')))
                    : ''}</span
                >
              </button>
              {#if person.payment}
                <div class="participant-payment"><span class="booking-number">{person.payment.reference}</span><span class="payment-status-amount"><strong class="payment-state" class:payment-approved={person.payment.state==='verified'}>{person.status==='cancelled'?(nl?'Geannuleerd':'Cancelled'):person.payment.bookingState==='reserved'?(nl?'Gereserveerd':'Reserved'):person.payment.state==='verified'?(nl?'Betaald ✓':'Paid ✓'):(nl?'Betaling open':'Payment pending')}</strong></span>{#if person.payment.receivedCents}<span>{nl?'Ontvangen':'Received'}: €{person.payment.receivedCents/100}</span>{/if}{#if person.payment.receivedCents>person.payment.expectedCents}<span>{nl?'Extra, apart beoordelen':'Extra, review separately'}: €{(person.payment.receivedCents-person.payment.expectedCents)/100}</span>{/if}{#if person.payment.bankReference && person.payment.bankReference!==person.payment.reference}<span class="linked-reference">{nl?'Gekoppelde bankreferentie':'Linked bank reference'}: {person.payment.bankReference}</span>{/if}{#if matchedReferences.includes(person.payment.reference)}<span class="match-label">✓ CSV match</span>{/if}{#if person.payment.undoId && person.status==='confirmed'}<form method="POST" action={`?event=${encodeURIComponent(gathering.id)}&/undoPayment`} use:enhance><input type="hidden" name="eventId" value={gathering.id}/><input type="hidden" name="reviewId" value={person.payment.undoId}/><input type="hidden" name="version" value={person.payment.version}/><button type="submit" class="undo-review">↶ {nl?'Ongedaan maken':'Undo review'}</button></form>{/if}</div>
              {:else}<AdminPersonControls
                {person}
                onCostPreview={previewCost}
                eventId={gathering.id}
                {nl}
                attendanceOpensAt={gathering.attendanceOpensAt}
                full={gathering.confirmed >= gathering.capacity}
                now={data.now}
                cancelled={gathering.status === 'cancelled'}
              />{/if}
            </div>
            {#if editingPerson === person.id}<div
                class="admin-editor"
                transition:slide={{duration:motionDuration}}
                id={`person-editor-${person.id}`}
              >
                {#if gathering.status === 'scheduled' && gathering.ends_at > data.now}<form
                    method="POST"
                    action={`?event=${encodeURIComponent(gathering.id)}&/${person.walk_in ? 'walkInSave' : 'personSave'}`}
                    class="form-grid"
                  >
                    <input type="hidden" name="id" value={person.id} /><input
                      type="hidden"
                      name="version"
                      value={person.version}
                    />
                    <label
                      >{nl ? 'Naam' : 'Name'}<input
                        name="fullName"
                        value={person.full_name}
                        maxlength="160"
                        required
                      /></label
                    >
                    {#if !person.walk_in}<input
                        name="email"
                        type="hidden"
                        value={person.email_normalized ?? ''}
                      />{/if}
                    {#if person.payment?.bookingState}<input type="hidden" name="role" value={person.role}/><input type="hidden" name="extraGuests" value={person.extra_guests}/><p class="small full">{nl?'Rol en groepsgrootte staan vast voor deze betaalreservering.':'Role and group size are fixed for this payment reservation.'}</p>{:else}<div class="full admin-role-guests">
                      <label
                        >{nl ? 'Rol' : 'Role'}<select name="role" value={person.role}
                          >{#each Object.entries(roles) as [value, label]}<option {value}
                              >{label[nl ? 0 : 1]}</option
                            >{/each}</select
                        ></label
                      >
                    <label
                      >{nl ? 'Extra gasten' : 'Additional guests'}<input
                        type="number"
                        name="extraGuests"
                        value={person.extra_guests}
                        min="0"
                        max="99"
                        required
                      /></label
                    >
                    </div>{/if}
                    <label class="full"
                      >{nl ? 'Notities' : 'Notes'}<textarea
                        name="comments"
                        rows="2"
                        maxlength="2000">{person.comments ?? ''}</textarea
                      ></label
                    >
                    {#if person.walk_in}<p class="small full">
                        {nl
                          ? 'Zet geen dieet- of allergiegegevens in deze notities.'
                          : 'Do not include dietary or allergy information in these notes.'}
                      </p>{/if}
                    <button class="button">{nl ? 'Opslaan' : 'Save'}</button>
                  </form>
                {:else}<p>
                    {person.email_normalized ?? (nl ? 'Gast zonder e-mail' : 'Name-only guest')}
                  </p>
                  {#if person.comments}<p>{person.comments}</p>{/if}{/if}
                <details class="participant-delete">
                  <summary>{nl ? 'Deelnemer verwijderen' : 'Delete participant'}</summary>
                  <form method="POST" action={`?event=${encodeURIComponent(gathering.id)}&/deletePerson`} use:enhance>
                    <input type="hidden" name="id" value={person.id} />
                    <input type="hidden" name="eventId" value={gathering.id} />
                    <input type="hidden" name="version" value={person.version} />
                    <p class="small">{nl ? 'Verwijdert deze aanmelding en de gekoppelde gegevens definitief.' : 'Permanently removes this registration and its linked records.'}</p>
                    <button class="button">{nl ? 'Definitief verwijderen' : 'Delete permanently'}</button>
                  </form>
                </details>
              </div>{/if}
          </li>{:else}<li class="card">
            {nl ? 'Nog geen bevestigde deelnemers.' : 'No confirmed participants yet.'}
          </li>{/each}
      </ul>
    </section>
      {/each}
      <nav class="admin-pagination" aria-label={nl ? 'Deelnemerspagina’s' : 'Participant pages'}>
        {#if data.page > 1}<a href="?event={encodeURIComponent(gathering.id)}&page={data.page - 1}"
            >← {nl ? 'Vorige' : 'Previous'}</a
          >{/if}
        {#if data.page * 200 < data.total}<a
            href="?event={encodeURIComponent(gathering.id)}&page={data.page + 1}"
            >{nl ? 'Volgende' : 'Next'} →</a
          >{/if}
      </nav>
    </div>
  </div>
{:else}<p>
    {nl ? 'Voeg een bijeenkomst toe om te beginnen.' : 'Add a gathering to get started.'}
  </p>{/if}

{#if data.selected}<PaymentPreview bind:this={paymentPreview} {nl} startsAt={data.selected.starts_at}/>{/if}
<div role="status" aria-live="polite" class="budget-copy-feedback">{budgetCopyStatus}</div>

<style>
 .undo-review{padding:7px 10px;margin-top:5px;border:1px solid #809577;border-radius:6px;background:white;color:#243b29;cursor:pointer;font-size:.8rem}.undo-review:hover{background:#e2edde}.linked-reference{font-size:.75rem;overflow-wrap:anywhere}
 .bank-match{background:#edf6ec!important;box-shadow:inset 4px 0 #3f704b}.participant-payment{display:grid;gap:4px;padding:10px 12px;border-radius:10px;background:#f5f7f1;border:1px solid #cbd4c3;color:#243b29;font-size:.9rem;line-height:1.5;min-width:0}.booking-number{font-weight:700;font-size:1rem;color:#243b29;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;user-select:all}.participant-payment .payment-approved,.match-label{color:var(--color-forest)}

  .budget-copy-feedback:not(:empty) { position: fixed; top: 16px; left: 50%; transform: translateX(-50%); z-index: 100; max-width: calc(100vw - 32px); padding: 12px 20px; border-radius: 12px; background: #e0f2e4; color: #174a2a; box-shadow: 0 4px 16px rgb(0 0 0 / .15); }

  .admin-people{list-style:none}
  :global(.admin-participants-panel .admin-people){margin:18px 0 0;border:0;border-radius:0;gap:6px;background:transparent;overflow:visible}
  :global(.admin-participants-panel .admin-people>li.card){padding:0;border:1px solid #dce1d5;border-radius:14px;background:#fff;box-shadow:0 2px 6px #263c2a05;overflow:hidden;transition:border-color 160ms,box-shadow 160ms}
  :global(.admin-participants-panel .admin-people>li.card:hover){border-color:#aabf9f}
  :global(.admin-participants-panel .admin-people>li.person-expanded){border-color:#77966a;box-shadow:0 3px 12px #31573a12}
  :global(.admin-participants-panel .admin-people>li.bank-match){background:#f4f9f0!important;box-shadow:inset 3px 0 #669355}
  .admin-person-header{display:grid;grid-template-columns:minmax(0,1fr) minmax(225px,1fr);gap:12px;padding:10px 14px;align-items:center}
  .admin-person-toggle{display:grid;grid-template-columns:32px minmax(0,1fr);column-gap:10px;row-gap:1px;align-items:center;padding:0;min-height:44px;outline-offset:5px;border-radius:7px}
  .person-expand-icon{grid-row:1/3;display:grid;place-items:center;width:32px;height:32px;border:1px solid #c8d6bf;border-radius:50%;background:#f2f6ec;color:#31573a;transition:background 160ms,transform 160ms}.person-expand-icon svg{width:18px;height:18px}.admin-person-toggle:hover .person-expand-icon{background:#dcebd4;transform:scale(1.06)}.admin-person-toggle[aria-expanded=true] .person-expand-icon{background:#31573a;color:white;border-color:#31573a}.admin-person-toggle strong{font-size:.95rem;line-height:1.4;min-width:0}.admin-person-role{grid-column:2;color:#64705d;font-size:.78rem}
  .participant-payment{border:0;border-left:1px solid #dce4d4;border-radius:0;background:transparent;padding:0 0 0 12px;gap:4px 10px;grid-template-columns:max-content minmax(0,1fr);align-items:center;font-size:.78rem}.booking-number{font-size:.85rem;letter-spacing:.025em}.payment-state{font-size:.75rem;font-weight:600;background:#f6edcf;color:#66531a;border-radius:999px;padding:2px 8px;justify-self:start}.payment-state.payment-approved{background:#e2efdc;color:#31573a}.match-label{font-size:.75rem;font-weight:600}.admin-people .admin-editor{background:#fafbf7;padding:18px;border-top:1px solid #dce4d4}
  :global(.admin-participants-panel .admin-new-gathering>summary){border-radius:12px;border-color:#b9cbb0;background:#eff5e9;transition:background 150ms,transform 150ms}
  :global(.admin-participants-panel .admin-new-gathering>summary:hover){background:#dfead7;transform:translateY(-1px)}
  @media(max-width:600px){.admin-person-header{grid-template-columns:1fr;padding:10px 12px;gap:6px}.admin-person-toggle{width:100%}.participant-payment{margin-left:42px;padding:6px 0 0;border-left:0;border-top:1px solid #dce4d4;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px}.participant-payment .booking-number{flex-basis:auto}.participant-payment form,.linked-reference{flex-basis:100%}.admin-people .admin-editor{padding:16px}}
  @media(prefers-reduced-motion:reduce){.person-expand-icon,:global(.admin-participants-panel .admin-people>li.card),:global(.admin-participants-panel .admin-new-gathering>summary){transition:none;transform:none!important}}
.participant-payment>span:not(.booking-number):not(.payment-amount):not(.match-label):not(.payment-status-amount),.participant-payment>form{grid-column:1/-1}.payment-state{white-space:nowrap}.match-label{justify-self:start}@media(min-width:601px){.participant-payment .booking-number{white-space:nowrap}}

  .admin-people .admin-editor{padding:12px 14px}
  .admin-people .admin-editor :global(form){margin-top:0;gap:10px}
  .admin-people .admin-editor :global(label){font-size:.85rem}
  .admin-people .admin-editor :global(input:not([type=hidden])),.admin-people .admin-editor :global(select),.admin-people .admin-editor :global(textarea){margin-top:4px;padding:8px 10px;border-radius:7px}
  .admin-people .admin-editor :global(input:not([type=hidden])),.admin-people .admin-editor :global(select){min-height:44px;height:44px}
  .admin-people .admin-editor :global(textarea){min-height:64px}
  .admin-people .admin-editor :global(.admin-role-guests){gap:10px}
  .admin-people .admin-editor :global(p){margin:0;font-size:.8rem;line-height:1.45}
  .admin-people .admin-editor :global(.button){padding:9px 16px;min-height:44px;justify-self:start}
  .admin-people .admin-editor .participant-delete{margin-top:10px;padding-top:8px;border-top:1px solid #e0e5d9}
  .admin-people .participant-delete>summary{padding:6px 0;min-height:36px;font-size:.8rem}
  .admin-people .participant-delete>summary::before{font-size:1rem}
  .admin-people .participant-delete>form{margin-top:8px}
  @media(max-width:600px){
    :global(.admin-participants-panel .admin-people){gap:6px;margin-top:12px}
    :global(.admin-participants-panel .admin-people>li.card){border-radius:11px}
    .admin-person-header{padding:8px 12px;gap:4px}
    .admin-person-toggle{column-gap:8px;grid-template-columns:30px minmax(0,1fr);min-height:44px}
    .person-expand-icon{width:30px;height:30px}.admin-person-toggle strong{font-size:.9rem}.admin-person-role{font-size:.74rem;line-height:1.25}
    .participant-payment{display:grid;grid-template-columns:minmax(0,1fr) max-content;gap:3px 8px;margin-left:38px;padding:3px 0 0;border:0;font-size:.75rem}
    .participant-payment .booking-number{grid-column:1;grid-row:1;font-size:.78rem;letter-spacing:0}

    .participant-payment .payment-state{grid-column:1;grid-row:2;font-size:.7rem;padding:1px 7px}
    .participant-payment .match-label{grid-column:2;grid-row:2;justify-self:end;font-size:.7rem}
    .admin-people .admin-editor{padding:10px 12px}
    .admin-people .admin-editor :global(.form-grid){gap:8px}
    .admin-people .admin-editor :global(.admin-role-guests){grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:8px}
    .admin-people .admin-editor :global(.button){width:100%;justify-content:center}
  }

  @media(max-width:600px){
    .admin-person-header:has(.participant-payment){grid-template-columns:minmax(0,1fr) max-content;gap:3px 8px;align-items:center;padding:10px 12px}
    .admin-person-header:has(.participant-payment) .admin-person-toggle{grid-column:1;grid-row:1/3;align-self:start;min-height:40px}
    .admin-person-header:has(.participant-payment) .admin-person-toggle strong{font-size:.86rem;line-height:1.3}
    .participant-payment{display:contents}
    .participant-payment .booking-number{grid-column:2;grid-row:1;justify-self:end;font-size:.7rem;white-space:nowrap;line-height:1.4}

    .participant-payment .payment-state{grid-column:1;grid-row:3;justify-self:start;margin-left:38px;line-height:1.4}
    .participant-payment .match-label{grid-column:2;grid-row:3;justify-self:end;line-height:1.4}
    .participant-payment>span:not(.booking-number):not(.payment-amount):not(.match-label):not(.payment-status-amount),.participant-payment>form{margin-left:38px;min-width:0}
  }
@media(max-width:600px){.participant-payment .payment-state{grid-column:2;grid-row:2;justify-self:end;margin-left:0}.participant-payment .match-label{grid-column:2;grid-row:3}}
.payment-status-amount{display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap}.participant-payment>.payment-status-amount{grid-column:2;grid-row:1}@media(min-width:601px){.participant-payment .match-label{grid-column:1;grid-row:2;justify-self:start}}@media(max-width:600px){.participant-payment>.payment-status-amount{grid-column:2;grid-row:2;justify-self:end;margin-left:0;justify-content:flex-end}.participant-payment .match-label{grid-column:2;grid-row:3}}
.role-amount{display:inline-flex;align-items:baseline;gap:5px;margin-left:5px;white-space:nowrap;color:#31573a}.role-amount::before{content:"·";color:#64705d}
</style>
