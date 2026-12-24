<script lang="ts">
  import {enhance} from '$app/forms';
  import {onMount,untrack} from 'svelte';
  import {getLocaleStore} from '$lib/locale-context';
  import {parseBankCsv,reconcilePayments,type BankRow} from '$lib/payment-csv';
  import {paymentBudget,type PaymentBooking} from '$lib/payments';
  import type {SubmitFunction} from '@sveltejs/kit';
  let {bookings,event,now,feedback}: {
    bookings:PaymentBooking[];
    event:{id:string;cutoff:number;endsAt:number;status:string};
    now:number;
    feedback:{paymentError?:string;paymentApproved?:number}|null;
  }=$props();
  const locale=getLocaleStore(), instance=$props.id();
  let nl=$derived($locale==='nl');
  let open=$state(false),rows=$state<BankRow[]>([]),fileName=$state(''),loaded=$state(false),problem=$state<'empty'|'invalid'|''>('');
  let checked=$state(false),saving=$state(false),clock=$state(untrack(()=>now));
  onMount(()=>{if(location.hash==='#payments')open=true;const timer=setInterval(()=>clock=Date.now(),1000);return()=>clearInterval(timer);});
  $effect(()=>{if(feedback)open=true;});
  let result=$derived(reconcilePayments(rows,bookings,event.id));
  let current=$derived(bookings.filter(b=>b.eventId===event.id));
  let budget=$derived(paymentBudget(current));
  let pending=$derived(current.filter(b=>b.status!=='cancelled' && ['pending','review'].includes(b.state)));
  let reviewOpens=$derived(event.cutoff+1800000);
  let closed=$derived(event.status!=='scheduled' || clock>=event.endsAt);
  let allowed=$derived(!closed && clock>=reviewOpens);
  const money=(cents:number)=>new Intl.NumberFormat(nl?'nl-NL':'en-GB',{style:'currency',currency:'EUR'}).format(cents/100);
  let reviewDate=$derived(new Intl.DateTimeFormat(nl?'nl-NL':'en-GB',{timeZone:'Europe/Amsterdam',weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(reviewOpens));
  const people=(n:number)=>`${n} ${nl?(n===1?'persoon':'personen'):(n===1?'person':'people')}`;
  const reason=(key:string)=>({outgoing:nl?'Uitgaande betaling':'Outgoing payment',unknown:nl?'Onbekende referentie':'Unknown reference',duplicate:nl?'Dubbele referentie':'Repeated reference',other_event:nl?'Voor een ander diner':'For another dinner',cancelled:nl?'Geannuleerde boeking':'Cancelled booking',partial:nl?'Deelbetaling':'Partial payment',overpayment:nl?'Te veel betaald':'Overpayment',review:nl?'Handmatig beoordelen':'Manual review'}[key]??key);
  async function readFile(e:Event){
    const input=e.currentTarget as HTMLInputElement,file=input.files?.[0];
    rows=[];loaded=false;problem='';checked=false;fileName=file?.name??'';
    if(!file)return;
    try {if(file.size>2_000_000)throw Error();const parsed=parseBankCsv(await file.text());rows=parsed.rows;loaded=true;if(parsed.warnings.length)problem='empty';}
    catch{problem='invalid';}finally{input.value='';}
  }
  const approve:SubmitFunction=({cancel})=>{
    if(!allowed || !checked || saving || !result.matches.length){cancel();return;}
    saving=true;
    return async({result:updateResult,update})=>{
      try {await update({reset:false});if(updateResult.type==='success'){rows=[];loaded=false;fileName='';checked=false;}}
      finally{saving=false;}
    };
  };
</script>

<details id="payments" class="payment-panel" bind:open>
  <summary>
    <span class="summary-icon" aria-hidden="true">€</span>
    <span class="summary-heading"><strong>{nl?'Betaalcontrole':'Payment review'}</strong><span>{nl?'Bankoverzicht vergelijken en betalingen goedkeuren':'Compare the statement and approve payments'}</span></span>
    <span class="pending-chip">{pending.length} {nl?'open':'pending'}</span>
    <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
  </summary>
  <div class="payment-body">
    <div class="payment-overview" aria-label={nl?'Betaaloverzicht':'Payment overview'}>
      <div><span>{nl?'Goedgekeurd ontvangen':'Approved receipts'}</span><strong>{money(budget.receivedCents)}</strong></div>
      <div><span>{nl?'Nog te controleren':'Still to check'}</span><strong>{pending.length} <small>{nl?'boekingen':'bookings'}</small></strong></div>
      <div><span>{nl?'Gangbudgetten':'Course budgets'}</span><strong class="course-totals">{money(budget.starterCents)} <i>/</i> {money(budget.mainCents)} <i>/</i> {money(budget.dessertCents)}</strong><small>{nl?'Voor · hoofd · na':'Starter · main · dessert'}</small></div>
    </div>
    <div class="upload-section">
      <div class="upload-copy"><h4>{nl?'1. Kies je bankoverzicht':'1. Choose your bank statement'}</h4><p>{nl?'Het CSV-bestand blijft op dit apparaat. Alleen goedgekeurde betaalreferenties en bedragen worden opgeslagen.':'The CSV stays on this device. Only approved payment references and amounts are saved.'}</p></div>
      <div class="upload-action">
        <label class="file-control" for={instance+'-csv'}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/></svg>
          <span>{fileName?(nl?'Ander bestand kiezen':'Choose another file'):(nl?'CSV-bestand kiezen':'Choose CSV file')}</span>
          <input id={instance+'-csv'} type="file" accept=".csv,text/csv" onchange={readFile}/>
        </label>
        <span class="file-name">{fileName || (nl?'bunq CSV · maximaal 2 MB':'bunq CSV · maximum 2 MB')}</span>
      </div>
    </div>
    {#if problem}<p class="notice" role="alert">{problem==='empty'?(nl?'Dit overzicht bevat geen betalingen. Er is niets gewijzigd.':'This statement contains no payments. Nothing changed.'):(nl?'Dit bestand kon niet worden gelezen. Controleer het CSV-formaat en de bedragen.':'This file could not be read. Check the CSV format and amounts.')}</p>{/if}
    {#if feedback?.paymentApproved!==undefined}<p class="success" role="status">{feedback.paymentApproved===0?(nl?'Deze betalingen waren al verwerkt.':'These payments were already processed.'):`${feedback.paymentApproved} ${nl?(feedback.paymentApproved===1?'betaling goedgekeurd.':'betalingen goedgekeurd.'):(feedback.paymentApproved===1?'payment approved.':'payments approved.')}`}</p>{/if}
    {#if feedback?.paymentError}<p class="notice" class:error={feedback.paymentError!=='not_open'} role="alert">{feedback.paymentError==='not_open'?(nl?`Goedkeuren kan vanaf ${reviewDate}. Je kunt het bestand nu al controleren.`:`Approval opens ${reviewDate}. You can review the file now.`):feedback.paymentError==='closed'?(nl?'Deze bijeenkomst is gesloten voor betaalgoedkeuring.':'This dinner is closed for payment approval.'):(nl?'Niet opgeslagen. De gegevens zijn mogelijk gewijzigd. Kies het bestand opnieuw en controleer de matches.':'Not saved. Details may have changed. Choose the file again and review the matches.')}</p>{/if}
    {#if loaded && !problem}
      <section class="match-section" aria-labelledby={instance+'-matches'}>
        <div class="section-heading"><h4 id={instance+'-matches'}>{nl?'2. Controleer de matches':'2. Review the matches'}</h4><span class="match-total">{result.matches.length} {result.matches.length===1?'match':'matches'} · {money(result.totalCents)}</span></div>
        <div class="match-list">
          {#each result.matches as match}
            {@const booking=bookings.find(b=>b.reference===match.reference)!}
            <div class="match-row"><span class="match-check" aria-hidden="true">✓</span><div class="match-person"><strong>{booking.fullName}</strong><span>{people(booking.extraGuests+1)} <span aria-hidden="true">·</span> <code>{match.reference}</code></span></div><strong class="match-amount">{money(match.expectedCents)}</strong></div>
          {:else}<p class="empty">{nl?'Geen nieuwe, exacte matches in dit bestand.':'No new exact matches in this file.'}</p>{/each}
        </div>
        {#if result.exceptions.length}
          <div class="exceptions"><h5>{result.exceptions.length} {nl?'apart te controleren':'to review separately'}</h5>{#each result.exceptions as item}<div class="exception-row"><div><strong>{reason(item.reason)}</strong><span>{nl?'Regel':'Row'} {item.row}{item.reference?' · '+item.reference:''}</span></div><strong>{item.cents!==undefined?money(item.cents):''}</strong></div>{/each}<p>{nl?'Controleer deze regels zelf in bunq. Ze worden niet automatisch goedgekeurd.':'Check these rows in bunq. They will not be approved automatically.'}</p></div>
        {/if}
        {#if result.outstanding.length}<details class="outstanding"><summary>{result.outstanding.length} {nl?'boekingen nog te controleren':'bookings still to check'}</summary>{#each result.outstanding as booking}<div class="exception-row"><span>{booking.fullName} · {people(booking.extraGuests+1)}</span><strong>{money(booking.expectedCents)}</strong></div>{/each}<p>{nl?'Een ontbrekende bankregel annuleert geen reservering.':'A missing bank row does not cancel a reservation.'}</p></details>{/if}
      </section>
      {#if result.matches.length}
        <form class="approval-bar" method="POST" action={`?event=${encodeURIComponent(event.id)}&/approvePayments`} use:enhance={approve} aria-busy={saving}>
          <input type="hidden" name="eventId" value={event.id}/><input type="hidden" name="matches" value={JSON.stringify(result.matches)}/>
          <label class="bank-confirm"><input type="checkbox" name="bankChecked" bind:checked required/><span>{nl?'Ik heb deze matches en eventuele uitzonderingen in bunq gecontroleerd.':'I checked these matches and any exceptions in bunq.'}</span></label>
          <button class="button" disabled={!allowed || !checked || saving}>{saving?(nl?'Opslaan…':'Saving…'):(nl?'Betalingen goedkeuren':'Approve payments')}</button>
        </form>
      {/if}
    {/if}
    {#if !allowed}<p class="timing-note">{closed?(nl?'Deze bijeenkomst is gesloten voor betaalgoedkeuring.':'This dinner is closed for payment approval.'):(nl?`Je kunt nu controleren. Goedkeuren kan vanaf ${reviewDate}.`:`You can review now. Approval opens ${reviewDate}.`)}</p>{/if}
    {#if budget.retainedCancellationCents}<p class="notice">{nl?'Ontvangen voor geannuleerde boekingen, apart te beoordelen':'Received for cancelled bookings, review separately'}: {money(budget.retainedCancellationCents)}</p>{/if}
    <p class="prototype-note">{nl?'Lokaal prototype · Geen automatische annuleringen, mails of terugbetalingen.':'Local prototype · No automatic cancellations, emails or refunds.'}</p>
  </div>
</details>

<style>
  .payment-panel{margin:0 0 24px;border:1px solid var(--color-line);border-radius:14px;background:white;overflow:hidden;scroll-margin-top:24px}
  .payment-panel>summary{display:flex;align-items:center;gap:14px;padding:20px 24px;cursor:pointer;list-style:none}
  .payment-panel>summary::-webkit-details-marker{display:none}.payment-panel>summary:hover{background:#f4f7ef}.payment-panel>summary:focus-visible{outline:2px solid var(--color-forest);outline-offset:-3px}
  .summary-icon{display:grid;place-items:center;flex:0 0 40px;height:40px;border-radius:12px;background:#e4f0e5;color:var(--color-forest);font-size:1.35rem;font-weight:700}
  .summary-heading{display:grid;gap:3px;flex:1;min-width:0}.summary-heading>strong{font-size:1.08rem;color:var(--color-forest)}.summary-heading>span{font-size:.88rem;color:var(--color-inksoft)}
  .pending-chip,.match-total{padding:6px 12px;border-radius:999px;font-size:.85rem;font-weight:700;background:var(--color-paper2);white-space:nowrap}.chevron{width:20px;height:20px;flex-shrink:0}.payment-panel[open]>summary .chevron{transform:rotate(180deg)}
  .payment-body{padding:0 24px 24px;border-top:1px solid var(--color-line)}
  .payment-overview{display:grid;grid-template-columns:1fr 1fr 1.4fr;gap:16px;margin:24px 0}
  .payment-overview>div{display:grid;align-content:start;gap:7px;padding:16px 18px;border-radius:10px;background:#f6f7f1}.payment-overview>div>span,.payment-overview small{color:var(--color-inksoft);font-size:.82rem}.payment-overview strong{font-size:1.45rem;color:var(--color-forest)}.payment-overview strong small{font-weight:400}.payment-overview .course-totals{font-size:1.12rem}.course-totals i{font-style:normal;color:#a6ac9c;margin-inline:4px}
  .upload-section{display:flex;align-items:center;justify-content:space-between;gap:28px;padding:22px;border:1px dashed #c5ccbe;border-radius:12px;background:#fdfcf8}.upload-copy{max-width:640px}h4{font-size:1rem;margin:0 0 9px}p{line-height:1.55}.upload-copy p{font-size:.9rem;color:var(--color-inksoft);margin:0}.upload-action{display:grid;gap:8px;justify-items:center;flex-shrink:0;max-width:100%}
  .file-control{position:relative;display:inline-flex;align-items:center;gap:9px;padding:12px 16px;border:1px solid var(--color-forest);border-radius:7px;background:white;color:var(--color-forest);font-weight:700;cursor:pointer;min-height:44px}.file-control svg{width:20px;height:20px}.file-control:hover{background:#eaf1e7}.file-control:focus-within{outline:2px solid var(--color-forest);outline-offset:3px}.file-control input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.file-name{max-width:240px;font-size:.78rem;color:var(--color-inksoft);overflow-wrap:anywhere;text-align:center}
  .section-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;margin:28px 0 14px}.section-heading h4{margin:0}.match-total{background:#e5f1e7;color:var(--color-forest)}.match-list{border:1px solid var(--color-line);border-radius:10px;overflow:hidden}.match-row{display:flex;align-items:center;gap:14px;padding:17px 18px}.match-row+.match-row{border-top:1px solid #e8e9e1}.match-check{display:grid;place-items:center;flex:0 0 28px;height:28px;border-radius:50%;background:#e6f2e7;color:var(--color-forest)}.match-person{flex:1;min-width:0;display:grid;gap:5px}.match-person>span{font-size:.82rem;color:var(--color-inksoft)}code{font:inherit;font-size:.78rem;overflow-wrap:anywhere}.match-amount{white-space:nowrap;color:var(--color-forest)}.empty{padding:18px;margin:0;color:var(--color-inksoft)}
  .exceptions{margin-top:18px;padding:18px;background:#fff7d9;border-radius:10px}.exceptions h5{font-size:.92rem;margin:0 0 8px}.exception-row{display:flex;justify-content:space-between;align-items:start;gap:16px;padding:10px 0;font-size:.88rem}.exception-row>div{display:grid;gap:3px;min-width:0}.exception-row span{overflow-wrap:anywhere}.exception-row div>span,.exceptions p,.outstanding p{font-size:.8rem;color:var(--color-inksoft)}.exceptions p{margin:9px 0 0}.outstanding{margin-top:18px;padding:14px 18px;border:1px solid var(--color-line);border-radius:10px}.outstanding summary{cursor:pointer;font-size:.9rem;font-weight:700}.outstanding p{margin:8px 0 0}
  .approval-bar{display:flex;align-items:center;justify-content:space-between;gap:24px;margin-top:24px;padding-top:22px;border-top:1px solid var(--color-line)}.bank-confirm{display:flex;align-items:center;gap:12px;max-width:680px;min-height:44px;font-size:.9rem;line-height:1.5}.bank-confirm input{appearance:auto;width:20px;height:20px;margin:0;flex-shrink:0;accent-color:var(--color-forest)}.approval-bar .button{flex-shrink:0;min-height:46px}.approval-bar button:disabled{opacity:.5;cursor:not-allowed}
  .notice,.success{margin:18px 0 0;padding:14px 16px;border-radius:8px;font-size:.9rem;background:#fff4ce;color:#69551d}.notice.error{background:#fff0f2;color:#8f2545}.success{background:#e5f2e5;color:var(--color-forest)}.timing-note{padding:13px 16px;background:#fff7da;border-radius:8px;color:#6b5825;font-size:.85rem;margin:20px 0 0}.prototype-note{font-size:.76rem;color:var(--color-inksoft);margin:18px 0 0}
  @media(max-width:750px){.upload-section,.approval-bar{align-items:stretch;flex-direction:column}.upload-action{align-self:start;justify-items:start}.file-name{text-align:left}.payment-overview{grid-template-columns:1fr 1fr}.payment-overview>div:last-child{grid-column:1/-1}.approval-bar{gap:16px}.section-heading{align-items:start;flex-wrap:wrap}}
  @media(max-width:450px){.payment-panel>summary{padding:16px;gap:10px}.summary-heading>span{display:none}.summary-icon{flex-basis:34px;height:34px}.payment-body{padding:0 16px 18px}.payment-overview{gap:10px;margin:18px 0}.payment-overview>div{padding:13px}.upload-section{padding:16px;gap:18px}.match-row{padding:14px 12px;gap:10px}.match-person>span{display:grid;gap:3px}.match-person>span>span{display:none}.match-check{flex-basis:24px;height:24px}.match-amount{align-self:start;font-size:.9rem}.pending-chip{padding:5px 9px}.summary-heading>strong{font-size:1rem}}
</style>
