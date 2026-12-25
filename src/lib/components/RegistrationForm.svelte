<script lang="ts">
  import DietaryFields from '$lib/components/DietaryFields.svelte';
  import { enhance } from '$app/forms';
  import { tick,onMount } from 'svelte';
  import {SIGNUP_MEMORY_KEY,SIGNUP_MEMORY_DAYS,readSignupIdentity,saveSignupIdentity} from '$lib/signup-memory';
  import type { SubmitFunction } from '@sveltejs/kit';
  import { getLocaleStore } from '$lib/locale-context';
  import { siteCopy } from '$lib/site-copy';
  import { registrationCopy } from '$lib/registration-copy';
  let {
    fixedEventId = '',
    quickDetails,
    ready,
    submissionToken,
    formGuard,
    gatherings,
    error,
    fields = [],
    selectedEventId = $bindable(''),
  }: {
    fixedEventId?:string;
    quickDetails?:{date:string;weekday:string;venue:string;time:string};
    ready: boolean;
    submissionToken: string;
    formGuard: string;
    gatherings: {
      paymentPilot?:boolean;
      canRegisterGuest?:boolean;canRegisterHelper?:boolean;
      helperPlacesLeft?:number;
      id: string;
      startsAt: number;
      canRegister: boolean;
      registrationOpensAt: number;
      availability: string;
    }[];
    error?: string;
    fields?: string[];
    selectedEventId?: string;
  } = $props();
  const locale = getLocaleStore();
  let t = $derived(siteCopy[$locale]);
  let r = $derived(registrationCopy[$locale]);
  let roleChoice=$state<'guest'|'helper_chef'>('guest');
  let pending = $state(false);
  let networkError = $state(false);
  let formElement = $state<HTMLFormElement>();
  let errorSummary = $state<HTMLParagraphElement>();
  let extraGuests = $state<number | undefined>(0);
  let extraOpen = $state(false);
  let commentsOpen = $state(false);
  let reminderOnly = $state(false);
  let fullName=$state(''),email=$state(''),rememberIdentity=$state(false),identitySaved=$state(false);
  onMount(()=>{
    if(!quickDetails)return;
    try{const value=readSignupIdentity(localStorage.getItem(SIGNUP_MEMORY_KEY));
      if(value){fullName=value.fullName;email=value.email;rememberIdentity=true;identitySaved=true;}
      else localStorage.removeItem(SIGNUP_MEMORY_KEY);
    }catch{/* Optional device preference must not block signup. */}
  });
  function forgetIdentity(clear=false){
    try{localStorage.removeItem(SIGNUP_MEMORY_KEY);}catch{/* Unavailable device storage. */}
    rememberIdentity=false;identitySaved=false;if(clear){fullName='';email='';}
  }
  function persistIdentity(){
    if(!quickDetails)return;
    if(!rememberIdentity){forgetIdentity();return;}
    const value=saveSignupIdentity(fullName,email);
    try{if(value)localStorage.setItem(SIGNUP_MEMORY_KEY,value);}catch{/* Signup remains valid without device storage. */}
  }
  let available = $derived(ready && gatherings.some((event) => event.canRegister && (!fixedEventId || event.id===fixedEventId)));
  let effectiveEventId = $derived(fixedEventId || (gatherings.find(event => event.id === selectedEventId && event.canRegister)?.id ?? gatherings.find(event => event.canRegister)?.id ?? ''));
  let paymentPilot=$derived(gatherings.find(e=>e.id===effectiveEventId)?.paymentPilot===true);
  let selectedGathering=$derived(gatherings.find(e=>e.id===effectiveEventId));
  let guestAvailable=$derived(!paymentPilot || selectedGathering?.canRegisterGuest!==false);
  let helperAvailable=$derived(!paymentPilot || selectedGathering?.canRegisterHelper!==false);
  let effectiveRole=$derived(roleChoice==='helper_chef' && helperAvailable?'helper_chef':guestAvailable?'guest':'helper_chef');
  $effect(()=>{if(effectiveRole==='helper_chef'){extraGuests=0;extraOpen=false;}});
  let formatter = $derived(
    new Intl.DateTimeFormat($locale === 'nl' ? 'nl-NL' : 'en-GB', {
      timeZone: 'Europe/Amsterdam',
      weekday: 'short',
      day: 'numeric',
      month: 'long',
    }),
  );
  const submit: SubmitFunction = () => {
    pending = true;
    networkError = false;
    return async ({ result, update }) => {
      pending = false;
      if(result.type==='success' || result.type==='redirect')persistIdentity();
      if (result.type === 'error') {
        networkError = true;
        await tick();
        errorSummary?.focus();
        return;
      }
      await update({ reset: false });
      if (result.type === 'failure') {
        await tick();
        const invalid = formElement?.querySelector<HTMLElement>('[aria-invalid="true"]');
        // A visitor may have closed a section after an earlier failed submit.
        // Reopen every enclosing disclosure before focusing the invalid field.
        let parent = invalid?.parentElement;
        while (parent && parent !== formElement) {
          if (parent instanceof HTMLDetailsElement) parent.open = true;
          parent = parent.parentElement;
        }
        (invalid ?? errorSummary)?.focus();
      }
    };
  };
</script>

<div class="card lift registration-preview" class:quick-form={!!quickDetails}>
  {#if quickDetails}<header class="quick-heading"><p class="quick-weekday">{quickDetails.weekday}</p><h1>{quickDetails.date}</h1><p class="quick-venue">{quickDetails.venue}</p><div class="quick-facts"><span>{$locale==='nl'?'Diner':'Dinner'} · {quickDetails.time}</span><span>€7 {$locale==='nl'?'p.p.':'per person'}</span></div></header>{:else}<h3>{t.formTitle}</h3>{/if}
  {#if !available}<p id="form-notice" class="form-notice">{r.unavailable}</p>{/if}
  {#if error || networkError}<p
      bind:this={errorSummary}
      tabindex="-1"
      class="form-error"
      role="alert"
    >
      {networkError
        ? r.errors.server
        : (r.errors[error as keyof typeof r.errors] ?? r.errors.invalid)}
    </p>{/if}
  <form
    bind:this={formElement}
    method="POST"
    action="?/register"
    use:enhance={submit}
    aria-describedby={available ? (quickDetails ? undefined : 'registration-privacy') : 'form-notice'}
    aria-busy={pending}
  >
    <fieldset disabled={!available || pending}>
      <legend class="sr-only">{quickDetails?.date??t.formTitle}</legend>
      <input type="hidden" name="formGuard" value={formGuard} />
      <div class="registration-trap" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off" /></label></div>
      <input type="hidden" name="submissionToken" value={submissionToken} /><input
        type="hidden"
        name="language"
        value={$locale}
      />
      <div class="form-grid">
        <label class="full"
          >{t.name}{#if effectiveRole!=='helper_chef'} <span class="optional">({t.optional})</span>{/if}<input
            name="fullName"
            bind:value={fullName}
            type="text"
            autocomplete="given-name"
            required={effectiveRole==='helper_chef'}
            maxlength="160"
            aria-invalid={fields.includes('fullName')}
            aria-describedby={fields.includes('fullName') ? 'fullName-error' : undefined}
          />{#if fields.includes('fullName')}<span id="fullName-error" class="field-error"
              >{r.fields.fullName}</span
            >{/if}</label
        >
        <label class="full"
          >{t.email}<input
            name="email"
            bind:value={email}
            type="email"
            autocomplete="email"
            maxlength="254"
            required
            aria-invalid={fields.includes('email')}
            aria-describedby={fields.includes('email') ? 'email-error' : undefined}
          />{#if fields.includes('email')}<span id="email-error" class="field-error"
              >{r.fields.email}</span
            >{/if}</label
        >
        {#if fixedEventId}<p class="quick-role full" aria-live="polite">{$locale==='nl'?'Je meldt je aan als':'You’re joining as'} <strong>{effectiveRole==='helper_chef'?t.helper:t.guest}</strong></p><input type="hidden" name="role" value={effectiveRole}/><label class="consent full"><input type="checkbox" checked={roleChoice==='helper_chef' && helperAvailable} required={paymentPilot && !guestAvailable} disabled={!helperAvailable} onchange={e=>roleChoice=e.currentTarget.checked?'helper_chef':'guest'}/><span>{$locale==='nl'?'Ik help koken vanaf 17:00 (beginners welkom).':'I can help cook from 17:00 (beginners welcome).'}{#if selectedGathering?.helperPlacesLeft!==undefined}<small class="helper-remaining">{selectedGathering.helperPlacesLeft} / 3 {$locale==='nl'?'hulpchefplekken vrij':'helper-chef places left'}</small>{/if}</span></label>{:else}<label
          >{t.role}<select name="role" value={effectiveRole} onchange={e=>roleChoice=e.currentTarget.value as 'guest'|'helper_chef'} required
            ><option value="guest" disabled={!guestAvailable}>{t.guest} · €7</option><option value="helper_chef" disabled={!helperAvailable}
              >{t.helper} · €7</option
            ></select
          ></label
        >
        {/if}
        {#if fixedEventId}<input type="hidden" name="eventId" value={fixedEventId}/>{:else}<label
          >{t.date}<select
            name="eventId"
            value={effectiveEventId}
            onchange={(event) => selectedEventId = event.currentTarget.value}
            required
            aria-invalid={fields.includes('eventId')}
            aria-describedby={fields.includes('eventId') ? 'eventId-error' : undefined}
            ><option value="" disabled>{t.date}</option
            >{#each gatherings as gathering}<option
                value={gathering.id}
                disabled={!gathering.canRegister}
                >{formatter.format(gathering.startsAt)}{#if gathering.availability === 'not_open'}
                  — {$locale === 'nl' ? 'opent' : 'opens'}
                  {formatter.format(gathering.registrationOpensAt)}{/if}</option
              >{/each}</select
          >{#if fields.includes('eventId')}<span id="eventId-error" class="field-error"
              >{r.fields.eventId}</span
            >{/if}</label
        >
        {/if}
        {#if paymentPilot && available && !guestAvailable}<p class="small full">{$locale==='nl'?'Gastplaatsen zijn vol. Er is nog plek voor een hulpchef vanaf 17:00.':'Guest places are full. A Helper Chef place is still available from 17:00.'}</p>{/if}
        {#if !quickDetails}<p class="small full">{$locale === 'nl' ? 'Hoofdchef? Doe eerst een keer mee en meld je daarna via de WhatsApp-community.' : 'Main Chef? Join a dinner first, then sign up through our WhatsApp community.'}</p>{/if}
        {#if effectiveRole==='helper_chef'}<input type="hidden" name="extraGuests" value="0"/><p class="small full">{$locale==='nl'?'Als hulpchef meld je alleen jezelf aan. Nodig je iemand uit? Vraag die persoon om zich apart aan te melden.':'Helper chefs register individually. Inviting someone? Ask them to register separately.'}</p>{:else}<details class="full form-extra" open={extraOpen || fields.includes('extraGuests')} ontoggle={(event) => extraOpen = event.currentTarget.open}>
          <summary>{$locale === 'nl' ? 'Neem je iemand mee?' : 'Bringing someone?'}{#if extraGuests} <span class="optional">(+{extraGuests})</span>{/if}</summary>
        <label
          >{$locale === 'nl'
            ? 'Aantal extra gasten'
            : 'Extra guests'}<input
            name="extraGuests"
            type="number"
            bind:value={extraGuests}
            oninvalid={(event) => { extraOpen = true; const section = event.currentTarget.closest('details'); if (section) section.open = true; }}
            min="0"
            max="99"
            required
            aria-invalid={fields.includes('extraGuests')}
            aria-describedby="extra-guests-help"
          /><span id="extra-guests-help" class="small muted"
            >{$locale === 'nl'
              ? paymentPilot ? 'Zonder jezelf · €7 per extra gast. Je reserveert en betaalt voor de hele groep.' : 'Zonder jezelf · €7 per extra gast. Jullie groep blijft bij elkaar, ook op de wachtlijst.'
              : paymentPilot ? 'Excluding you · €7 per extra guest. Reserve and pay for the whole group.' : 'Excluding you · €7 per extra guest. Your group stays together, including on the waiting list.'}</span
          ></label
        >
        </details>{/if}
        <DietaryFields nl={$locale === 'nl'} compact simple invalid={fields.includes('dietaryNotes')} expanded={fields.includes('dietaryConsent')} error={r.fields.dietaryNotes}>
        <label class="consent full"
          ><input
            type="checkbox"
            name="dietaryConsent"
            aria-invalid={fields.includes('dietaryConsent')}
            aria-describedby={fields.includes('dietaryConsent')
              ? 'dietaryConsent-error'
              : undefined}
          /><span
            >{t.consent}{#if fields.includes('dietaryConsent')}<span
                id="dietaryConsent-error"
                class="field-error">{r.fields.dietaryConsent}</span
              >{/if}</span
          ></label
        >
        </DietaryFields>
        <details class="full form-extra" open={commentsOpen || fields.includes('comments')} ontoggle={(event) => commentsOpen = event.currentTarget.open}>
          <summary>{t.comments} <span class="optional">({t.optional})</span></summary>
          <p id="comments-help" class="small muted">{$locale === 'nl' ? 'Voor allergieën, intoleranties of ingrediënten die je wilt vermijden: gebruik ‘Allergieën of intoleranties’ hierboven.' : 'For allergies, intolerances or ingredients to avoid, use ‘Allergies or intolerances’ above.'}</p>
        <label class="full"
          ><span class="sr-only">{t.comments}</span><textarea
            name="comments"
            rows="2"
            maxlength="2000"
            aria-invalid={fields.includes('comments')}
            aria-describedby={fields.includes('comments') ? 'comments-help comments-error' : 'comments-help'}
          ></textarea>{#if fields.includes('comments')}<span id="comments-error" class="field-error"
              >{r.fields.comments}</span
            >{/if}</label
        >
        </details>
      </div>
      {#if quickDetails}<div class="identity-memory"><label class="consent"><input type="checkbox" checked={rememberIdentity} onchange={event=>{rememberIdentity=event.currentTarget.checked;if(!rememberIdentity)forgetIdentity();}}/><span>{$locale==='nl'?'Bewaar mijn naam en e-mail voor de volgende keer':'Remember my name and email for next time'}<small>{$locale==='nl'?'Alleen op dit apparaat':'Only on this device'} · {SIGNUP_MEMORY_DAYS} {$locale==='nl'?'dagen':'days'}</small></span></label>{#if identitySaved}<button class="forget-identity" type="button" onclick={()=>forgetIdentity(true)}>{$locale==='nl'?'Vergeet mijn gegevens':'Forget saved details'}</button>{/if}</div>{/if}
      <button class="button button-wide" type="submit"
        >{pending ? r.loading : paymentPilot ? ($locale==='nl'?'Reserveer en betaal':'Reserve and pay')+' · €'+7*(1+(extraGuests??0)) : reminderOnly ? ($locale === 'nl' ? 'Herinnering aanvragen' : 'Request reminder') : available ? r.submit : t.submit}</button
      >
      {#if !paymentPilot}<details class="reminder-option">
        <summary>{$locale === 'nl' ? 'Nog niet zeker? Ontvang een herinnering' : 'Not sure yet? Get a reminder'}</summary>
        <label class="consent"><input type="checkbox" name="undecided" bind:checked={reminderOnly} /><span>{$locale === 'nl' ? 'Mail me een herinnering voor dit diner. Er wordt geen plek gereserveerd.' : 'Email me a reminder for this dinner. No place is reserved.'}</span></label>
      </details>{/if}
      {#if paymentPilot}<p class="small">{quickDetails?($locale==='nl'?'Betaal vóór zaterdag 16:00 via je privélink.':'Pay before Saturday 16:00 using your private link.'):($locale==='nl'?'Na aanmelding reserveren we je plek. Bevestiging volgt na bankcontrole. Betaal vóór zaterdag 16:00 via je privélink.':'Signup reserves your place. Confirmation follows bank review. Pay before Saturday 16:00 using your private link.')}</p>{/if}
    </fieldset>
  </form>
  {#if !quickDetails}<p id="registration-privacy" class="small muted retention-note">{$locale === 'nl' ? 'Na het diner: allergieën 1 dag bewaard, overige gegevens 7 dagen.' : 'After dinner: allergies kept for 1 day, other details for 7 days.'} <a href={`/${$locale}/privacy`}>Privacy</a></p>{/if}
</div>

<style>
  .quick-role{font-size:.9rem;margin:0;color:var(--color-forest)}.helper-remaining{display:block;font-size:.78rem;color:var(--color-inksoft);margin-top:3px}
  .quick-form{border-radius:18px;padding:28px;max-width:100%;margin-inline:auto}.quick-heading{text-align:center}.quick-weekday{margin:0 0 5px;color:var(--color-inksoft);font-size:.9rem}.quick-heading h1{font-size:clamp(1.7rem,5vw,2.4rem);line-height:1.15;margin:0;text-wrap:balance}.quick-venue{margin:13px 0 9px;font-weight:600;color:var(--color-forest)}.quick-facts{display:flex;justify-content:center;align-items:center;gap:12px;flex-wrap:wrap;font-size:.88rem}.quick-facts>span{padding:6px 12px;border-radius:999px;background:#eef3e7;color:#314c36}.quick-form :global(fieldset){margin-top:24px}.quick-form :global(.form-grid){gap:13px}.identity-memory{margin-top:20px;font-size:.85rem}.identity-memory .consent{display:flex;align-items:start;gap:10px}.identity-memory input{flex-shrink:0;margin-top:3px}.identity-memory small{display:block;color:var(--color-inksoft);margin-top:3px;font-size:.75rem}.forget-identity{background:none;border:0;padding:5px 0;margin-top:7px;color:var(--color-forest);font-size:.8rem;text-decoration:underline;cursor:pointer}@media(max-width:600px){.quick-form{padding:22px 18px}.quick-facts{gap:8px}.quick-form .button-wide{min-height:48px}}
  .registration-trap { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); pointer-events:none; }
  .registration-preview :global(.form-grid) { gap: 16px; }
  .registration-preview :global(.form-extra > summary), .registration-preview :global(.dietary-fields > summary) { cursor: pointer; font-family: var(--font-display); font-size: .95rem; padding-block: 5px; }
  .registration-preview :global(.form-extra > label) { display: block; margin-top: 10px; }
  .registration-preview :global(.dietary-fields) { border: 0; padding: 0; }
  .registration-preview :global(.dietary-fields .consent) { display: flex; margin-top: 18px; }
  .reminder-option { margin-top: 16px; font-size: .85rem; }
  .reminder-option > summary { cursor: pointer; color: var(--color-forest); text-decoration: underline; text-underline-offset: 3px; }
  .reminder-option .consent { display: flex; gap: 10px; align-items: start; margin-top: 12px; line-height: 1.5; }
  .retention-note { font-size: .78rem; line-height: 1.5; }
  .retention-note a { color: var(--color-forest); text-underline-offset: 3px; }
@media(max-width:600px){.quick-form{border:0;border-radius:0;box-shadow:none;background:transparent;padding:16px 22px 10px}.quick-heading h1{font-size:1.65rem}.quick-venue{margin:8px 0}.quick-form :global(fieldset){margin-top:18px}.quick-form.registration-preview :global(.form-grid){gap:10px}.quick-form :global(input:not([type=checkbox]):not([type=hidden])){min-height:44px;padding-block:9px}.quick-form .identity-memory{margin-top:12px}.quick-form .retention-note{margin-top:10px}.quick-form :global(.form-extra > summary),.quick-form :global(.dietary-fields > summary){padding-block:3px}}
</style>
