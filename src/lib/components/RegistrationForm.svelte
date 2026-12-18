<script lang="ts">
  import DietaryFields from '$lib/components/DietaryFields.svelte';
  import { enhance } from '$app/forms';
  import { tick } from 'svelte';
  import type { SubmitFunction } from '@sveltejs/kit';
  import { getLocaleStore } from '$lib/locale-context';
  import { siteCopy } from '$lib/site-copy';
  import { registrationCopy } from '$lib/registration-copy';
  let {
    ready,
    submissionToken,
    formGuard,
    gatherings,
    error,
    fields = [],
    selectedEventId = $bindable(''),
  }: {
    ready: boolean;
    submissionToken: string;
    formGuard: string;
    gatherings: {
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
  let pending = $state(false);
  let networkError = $state(false);
  let formElement = $state<HTMLFormElement>();
  let errorSummary = $state<HTMLParagraphElement>();
  let extraGuests = $state<number | undefined>(0);
  let extraOpen = $state(false);
  let commentsOpen = $state(false);
  let reminderOnly = $state(false);
  let available = $derived(ready && gatherings.some((event) => event.canRegister));
  let effectiveEventId = $derived(gatherings.find(event => event.id === selectedEventId && event.canRegister)?.id ?? gatherings.find(event => event.canRegister)?.id ?? '');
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

<div class="card lift registration-preview">
  <h3>{t.formTitle}</h3>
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
    aria-describedby={available ? 'registration-privacy' : 'form-notice'}
    aria-busy={pending}
  >
    <fieldset disabled={!available || pending}>
      <legend class="sr-only">{t.formTitle}</legend>
      <input type="hidden" name="formGuard" value={formGuard} />
      <div class="registration-trap" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off" /></label></div>
      <input type="hidden" name="submissionToken" value={submissionToken} /><input
        type="hidden"
        name="language"
        value={$locale}
      />
      <div class="form-grid">
        <label class="full"
          >{t.name}<input
            name="fullName"
            type="text"
            autocomplete="name"
            maxlength="160"
            required
            aria-invalid={fields.includes('fullName')}
            aria-describedby={fields.includes('fullName') ? 'fullName-error' : undefined}
          />{#if fields.includes('fullName')}<span id="fullName-error" class="field-error"
              >{r.fields.fullName}</span
            >{/if}</label
        >
        <label class="full"
          >{t.email}<input
            name="email"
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
        <label
          >{t.role}<select name="role" required
            ><option value="guest">{t.guest} · €7</option><option value="helper_chef"
              >{t.helper} · €7</option
            ></select
          ></label
        >
        <label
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
        <p class="small full">{$locale === 'nl' ? 'Hoofdchef worden? Doe eerst een keer mee en sluit je aan bij onze WhatsApp-community. Hoofdchefs worden alleen via de community ingedeeld; de organisatoren leggen dit vast.' : 'Want to be a Main Chef? Attend a dinner first and join our WhatsApp community. Main Chefs are assigned through the community and recorded by the organizers.'}</p>
        <details class="full form-extra" open={extraOpen || fields.includes('extraGuests')} ontoggle={(event) => extraOpen = event.currentTarget.open}>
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
              ? 'Zonder jezelf · €7 per extra gast. Jullie groep blijft bij elkaar, ook op de wachtlijst.'
              : 'Excluding you · €7 per extra guest. Your group stays together, including on the waiting list.'}</span
          ></label
        >
        </details>
        <DietaryFields nl={$locale === 'nl'} compact simple invalid={fields.includes('dietaryNotes')} expanded={fields.includes('dietaryConsent')} error={r.fields.dietaryNotes}>
        <p class="small muted">{$locale === 'nl' ? 'Voor jou en je gasten. Selecteer alles wat vermeden moet worden.' : 'For you and your guests. Select everything that must be avoided.'}</p>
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
      <button class="button button-wide" type="submit"
        >{pending ? r.loading : reminderOnly ? ($locale === 'nl' ? 'Herinnering aanvragen' : 'Request reminder') : available ? r.submit : t.submit}</button
      >
      <details class="reminder-option">
        <summary>{$locale === 'nl' ? 'Nog niet zeker? Ontvang een herinnering' : 'Not sure yet? Get a reminder'}</summary>
        <label class="consent"><input type="checkbox" name="undecided" bind:checked={reminderOnly} /><span>{$locale === 'nl' ? 'Mail me een herinnering voor dit diner. Er wordt geen plek gereserveerd.' : 'Email me a reminder for this dinner. No place is reserved.'}</span></label>
      </details>
    </fieldset>
  </form>
  <p id="registration-privacy" class="small muted retention-note">{$locale === 'nl' ? 'Na het diner: allergieën 1 dag bewaard, overige gegevens 7 dagen.' : 'After dinner: allergies kept for 1 day, other details for 7 days.'} <a href={`/${$locale}/privacy`}>Privacy</a></p>
</div>

<style>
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
</style>
