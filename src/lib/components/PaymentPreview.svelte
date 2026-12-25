<script lang="ts">
  import {walkInPaymentRequest} from '$lib/payments';
  let {nl,startsAt}:{nl:boolean;startsAt:number}=$props();
  let dialog:HTMLDialogElement;
  let people=$state<number|undefined>(1),copied=$state(false);
  let valid=$derived(Number.isInteger(people) && people!>=1 && people!<=100);
  let request=$derived(walkInPaymentRequest(startsAt,valid?people:1));
  let date=$derived(new Intl.DateTimeFormat(nl?'nl-NL':'en-GB',{timeZone:'Europe/Amsterdam',day:'numeric',month:'long'}).format(startsAt));
  export function open(){people=1;copied=false;dialog.showModal();}
  async function copy(){try{await navigator.clipboard.writeText(request.url);copied=true;}catch{copied=false;}}
</script>
<dialog bind:this={dialog} aria-labelledby="walk-in-payment-title">
  <form method="dialog"><button class="close" aria-label={nl?'Sluiten':'Close'}>×</button></form>
  <span class="payment-icon" aria-hidden="true">€</span>
  <h2 id="walk-in-payment-title">{nl?'Betalen voor extra gasten':'Pay for walk-in guests'}</h2>
  <p>{date} · €7 {nl?'per persoon':'per person'}</p>
  <div class="people"><label for="walk-in-people">{nl?'Aantal personen':'Number of people'}</label><div class="people-control"><button type="button" aria-label={nl?'Eén minder':'One fewer'} disabled={!valid || people!<=1} onclick={()=>people=(people??1)-1}>−</button><input id="walk-in-people" type="number" min="1" max="100" step="1" bind:value={people}/><button type="button" aria-label={nl?'Eén meer':'One more'} disabled={!valid || people!>=100} onclick={()=>people=(people??1)+1}>+</button></div></div>
  {#if valid}<a class="button" href={request.url} target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">{nl?'Open bunq-betaalverzoek':'Open bunq payment request'} · €{request.cents/100}</a><button class="copy" type="button" onclick={copy}>{copied?(nl?'Link gekopieerd':'Link copied'):(nl?'Betaallink kopiëren':'Copy payment link')}</button>{:else}<p class="invalid" role="alert">{nl?'Kies 1 tot 100 personen.':'Choose 1 to 100 people.'}</p>{/if}
  <p class="note">{nl?'Controleer de betaling in bunq en leg deze vast bij de extra gast. Het openen van de link markeert niemand als betaald.':'Check the payment in bunq and record it with the walk-in guest. Opening this link does not mark anyone as paid.'}</p>
</dialog>
<style>
  dialog{position:fixed;inset:0;margin:auto;max-height:calc(100dvh - 32px);overflow-y:auto;width:min(410px,calc(100vw - 32px));border:1px solid var(--color-line);border-radius:20px;padding:24px;background:var(--color-paper);color:inherit;text-align:center}dialog::backdrop{background:rgb(0 0 0 / .45)}form{display:flex;justify-content:flex-end}.close{min-width:44px;min-height:44px;border:0;background:transparent;font-size:1.8rem;cursor:pointer}.payment-icon{display:grid;place-items:center;margin:0 auto 15px;width:54px;height:54px;background:#e5efdf;border-radius:16px;color:var(--color-forest);font-size:1.8rem}h2{font-size:1.4rem;margin:0;text-wrap:balance}p{font-size:.92rem}.people{display:grid;gap:8px;max-width:180px;margin:20px auto;font-size:.88rem}.people input{text-align:center}.button{display:flex;justify-content:center;min-height:48px}.copy{padding:10px;margin-top:8px;border:0;background:transparent;color:var(--color-forest);text-decoration:underline;cursor:pointer}.note{font-size:.8rem;line-height:1.6;color:var(--color-inksoft);margin-top:16px}.invalid{color:#8f2545}
.people{max-width:230px;font-weight:600}.people-control{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:8px;padding:8px;background:#edf3e8;border:1px solid #b5c5ae;border-radius:14px}.people-control button{width:44px;height:44px;border:1px solid #9aaf92;border-radius:10px;background:white;color:#31573a;font-size:1.5rem;cursor:pointer}.people-control button:hover:not(:disabled){background:#dce9d5}.people-control button:disabled{opacity:.4;cursor:not-allowed}.people-control input{width:100%;box-sizing:border-box;min-width:0;height:48px;padding:4px;border:0;background:transparent;font-size:1.5rem;font-weight:700;color:#253c2b;appearance:textfield}.people-control input::-webkit-inner-spin-button{appearance:none}.people-control :focus-visible{outline:2px solid #31573a;outline-offset:2px}
</style>
