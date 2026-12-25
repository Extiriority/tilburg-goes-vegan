<script lang="ts">
  import PaymentStatementPeriod from '$lib/components/PaymentStatementPeriod.svelte';
  import PaymentIssueHelp from '$lib/components/PaymentIssueHelp.svelte';
  import PaymentFlowHelp from '$lib/components/PaymentFlowHelp.svelte';
  import DuplicateRegistrationAdvice from '$lib/components/DuplicateRegistrationAdvice.svelte';
  import {checkStatementPeriod,statementCalendarDate,type StatementDates} from '$lib/payment-statement-period';
  import PaymentReferenceComparison from '$lib/components/PaymentReferenceComparison.svelte';
  import {referenceDistance,paymentCandidates,paymentReviewIssues,isWeakerReferenceMatch} from '$lib/payment-reference-review';
  import {BANK_REFERENCE} from '$lib/payments';
  import {enhance} from '$app/forms';
  import {onMount,untrack} from 'svelte';
  import {slide} from 'svelte/transition';
  import {getLocaleStore} from '$lib/locale-context';
  import {parseBankCsv,reconcilePayments,type BankRow} from '$lib/payment-csv';
  import {paymentBudget,type PaymentBooking} from '$lib/payments';
  import type {SubmitFunction} from '@sveltejs/kit';
  let {bookings,event,now,feedback,exportUrl=null,matchedReferences=$bindable<string[]>([])}: {
    exportUrl?:string|null;
    matchedReferences?:string[];
    bookings:PaymentBooking[];
    event:{id:string;opensAt:number;cutoff:number;endsAt:number;status:string};
    now:number;
    feedback:{paymentError?:string;paymentApproved?:number;paymentReviewed?:number;paymentUndone?:number}|null;
  }=$props();
  const locale=getLocaleStore(), instance=$props.id();
  let nl=$derived($locale==='nl');
  let open=$state(false),rows=$state<BankRow[]>([]),fileName=$state(''),loaded=$state(false),problem=$state<'empty'|'invalid'|''>('');
  let choices=$state<Record<number,string>>({});
  let previousChoices=$state<Record<number,string>>({});
  function choosePayer(row:number,reference:string){previousChoices[row]=choices[row]??'';choices[row]=reference;}
  let showAllBookings=$state<Record<number,boolean>>({});
  let dragDepth=$state(0),helpOpen=$state(false),reviewHelpOpen=$state(false);
  let fileReadId=0;
  let uploadExpanded=$state(false),reviewExpanded=$state(false),motionDuration=$state(180);
  onMount(()=>{motionDuration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:180;});
  let statementDates=$state<StatementDates>({values:[],unreadableRows:[]});
  let fileControl=$state<HTMLLabelElement>();
  let checked=$state(false),saving=$state(false),clock=$state(untrack(()=>now));
  onMount(()=>{if(location.hash==='#payments')open=true;const timer=setInterval(()=>clock=Date.now(),1000);return()=>clearInterval(timer);});
  $effect(()=>{if(feedback)open=true;});
  let result=$derived(reconcilePayments(rows,bookings,event.id));
  $effect(()=>{matchedReferences=result.matches.map(m=>m.reference);});
  let current=$derived(bookings.filter(b=>b.eventId===event.id));
  let budget=$derived(paymentBudget(current));
  let pending=$derived(current.filter(b=>b.status!=='cancelled' && ['pending','review'].includes(b.state)));
  let reviewOpens=$derived(event.cutoff+1800000);
  let closed=$derived(event.status!=='scheduled' || clock>=event.endsAt);
  let today=$derived(statementCalendarDate(clock));
  let periodCheck=$derived(checkStatementPeriod(fileName,statementDates,event.opensAt,event.cutoff,today));
  let periodKey=$derived(JSON.stringify({fileName,...periodCheck}));
  $effect(()=>{periodKey;checked=false;});
  let periodReady=$derived(!loaded || !periodCheck.blocking);
  let reviewReady=$derived(loaded && !problem && !periodCheck.blocking && result.exceptions.length===0);
  $effect(()=>{if(!reviewReady)reviewExpanded=false;});
  let allowed=$derived(!closed && periodReady);
  let early=$derived(clock<reviewOpens);
  const money=(cents:number)=>new Intl.NumberFormat(nl?'nl-NL':'en-GB',{style:'currency',currency:'EUR'}).format(cents/100);
  let reviewDate=$derived(new Intl.DateTimeFormat(nl?'nl-NL':'en-GB',{timeZone:'Europe/Amsterdam',weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(reviewOpens));
  let statementDate=$derived(new Intl.DateTimeFormat(nl?'nl-NL':'en-GB',{timeZone:'Europe/Amsterdam',day:'numeric',month:'short'}));
  let statementStart=$derived(event.opensAt>0?statementDate.format(event.opensAt):'');
  let statementEnd=$derived(statementDate.format(event.cutoff));
  const reason=(key:string)=>({walk_in:nl?'Betaling extra gast':'Walk-in payment',outgoing:nl?'Uitgaande betaling':'Outgoing payment',unknown:nl?'Onbekende referentie':'Unknown reference',duplicate:nl?'Dubbele referentie':'Repeated reference',other_event:nl?'Voor een ander diner':'For another dinner',cancelled:nl?'Geannuleerde boeking':'Cancelled booking',partial:nl?'Te weinig betaald':'Underpayment',overpayment:nl?'Te veel betaald':'Overpayment',review:nl?'Handmatig beoordelen':'Manual review'}[key]??key);
  function rejectFileFeedback(){
    if(!fileControl)return;
    const normal=getComputedStyle(fileControl).borderColor,reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const moves=reduced?[0,0,0]:[0,-2,4,-8,10,-12,8,-5,2,0];
    fileControl.animate(moves.map((x,i)=>({transform:`translateX(${x}px)`,borderColor:i===moves.length-1?normal:'#bf294e'})),{duration:reduced?650:950,easing:'ease-in-out'});
  }
  async function loadFile(file?:File){
    const readId=++fileReadId;
    rows=[];loaded=false;problem='';checked=false;choices={};previousChoices={};showAllBookings={};uploadExpanded=false;reviewExpanded=false;statementDates={values:[],unreadableRows:[]};fileName=file?.name??'';
    if(!file)return;
    try{if(file.size>2_000_000 || !(file.name.toLowerCase().endsWith('.csv') || file.type==='text/csv' || /^\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}_.+_export$/i.test(file.name)))throw Error();const parsed=parseBankCsv(await file.text());if(readId!==fileReadId)return;rows=parsed.rows;statementDates=parsed.dates;loaded=true;if(parsed.warnings.length)problem='empty';if(checkStatementPeriod(file.name,parsed.dates,event.opensAt,event.cutoff,statementCalendarDate(Date.now())).blocking)rejectFileFeedback();}
    catch{if(readId===fileReadId){problem='invalid';rejectFileFeedback();}}
  }
  async function readFile(e:Event){const input=e.currentTarget as HTMLInputElement;await loadFile(input.files?.[0]);input.value='';}
  function dragOver(e:DragEvent){e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect=saving?'none':'copy';}
  function dragEnter(e:DragEvent){e.preventDefault();if(!saving && e.dataTransfer?.types.includes('Files'))dragDepth++;}
  function dragLeave(e:DragEvent){e.preventDefault();dragDepth=Math.max(0,dragDepth-1);}
  async function dropFile(e:DragEvent){e.preventDefault();e.stopPropagation();dragDepth=0;if(saving)return;const files=e.dataTransfer?.files;
    if(!files || files.length!==1){await loadFile();problem='invalid';return;}await loadFile(files[0]);}
  function selectedBooking(item:{row:number;reference?:string}){const ref=choices[item.row]??(current.some(b=>b.reference===item.reference || b.bankReference===item.reference)?current.find(b=>b.reference===item.reference || b.bankReference===item.reference)!.reference:'');return current.find(b=>b.reference===ref);}
  const manual:SubmitFunction=({cancel})=>{if(!periodReady || closed || saving){cancel();return;}saving=true;return async({update})=>{try{await update({reset:false});checked=false;}finally{saving=false;}};};
  const approve:SubmitFunction=({cancel})=>{
    if(!allowed || !checked || saving || !result.matches.length){cancel();return;}
    saving=true;
    return async({result:updateResult,update})=>{
      try {await update({reset:false});if(updateResult.type==='success' && !result.exceptions.length){rows=[];loaded=false;fileName='';checked=false;}}
      finally{saving=false;}
    };
  };
</script>

<details id="payments" class="payment-panel" class:help-open={helpOpen} bind:open>
  <summary onclick={e=>{if((e.target as Element).closest('.flow-help'))e.preventDefault();}}>
    <span class="summary-icon" aria-hidden="true">€</span>
    <span class="summary-heading"><strong>{nl?'Betaalcontrole':'Payment review'}<PaymentFlowHelp {nl}/></strong><span>{nl?'Bankoverzicht vergelijken en betalingen goedkeuren':'Compare the statement and approve payments'}</span></span>
    <span class="pending-chip">{pending.length} {nl?'open':'pending'}</span>
    <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
  </summary>
  <div class="payment-body">
    {#if loaded && !problem && !periodCheck.blocking && !uploadExpanded}
      <div class="upload-complete" role="status"><span class="complete-check" aria-hidden="true">✓</span><div><strong>{nl?'1. Bankoverzicht gecontroleerd':'1. Statement checked'}</strong><span>{statementStart} – {statementEnd}{periodCheck.fallback?(nl?' · Inhoud gecontroleerd':' · Content checked'):''}</span></div><button type="button" class="change-statement" onclick={()=>uploadExpanded=true}>{nl?'Wijzigen':'Change'}</button></div>
    {:else}<div class="upload-reveal" transition:slide={{duration:motionDuration}}><div class="upload-section" class:drag-active={dragDepth>0} role="group" aria-label={nl?'CSV neerzetten of kiezen':'Drop or choose a CSV'} ondragover={dragOver} ondragenter={dragEnter} ondragleave={dragLeave} ondrop={dropFile}>
      <div class="upload-copy"><div class="upload-heading"><h4>{nl?'1. Kies je bankoverzicht':'1. Choose your bank statement'}</h4>
        <div class="export-help" role="group" onmouseleave={()=>helpOpen=false} onfocusout={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))helpOpen=false;}}>
          <button type="button" class="help-button" aria-label={nl?'Hoe exporteer ik een bunq CSV?':'How do I export a bunq CSV?'} aria-expanded={helpOpen} aria-controls={instance+'-export-help'} onmouseenter={()=>helpOpen=true} onfocus={()=>helpOpen=true} onclick={()=>helpOpen=true} onkeydown={e=>{if(e.key==='Escape')helpOpen=false;}}>i</button>
          {#if helpOpen}<div class="export-tooltip" id={instance+'-export-help'} role="region" aria-label={nl?'bunq exporthulp':'bunq export help'}>
            <button type="button" class="close-help" aria-label={nl?'Hulp sluiten':'Close help'} onclick={()=>helpOpen=false}>×</button><strong>{nl?'bunq CSV exporteren':'Export a bunq CSV'}</strong>
            <p><strong>Web:</strong> {nl?'Bankrekening → Instellingen → Bankafschrift exporteren.':'Bank account → Settings → Export Statement.'}</p><p><strong>App:</strong> {nl?'Profiel → Boekhouding → Bankafschrift exporteren.':'Profile → Accounting → Export Statement.'}</p>
            <ol><li>{nl?'Kies de TGV-bankrekening en de periode':'Choose the TGV receiving account and dates'}: {statementStart?statementStart+' – ':''}{statementEnd}.</li><li>{nl?'Kies CSV (.csv), exporteer en sleep het bestand hierheen.':'Select CSV (.csv), export, then drop the file here.'}</li></ol>
            <p>{nl?'Gebruik een CSV met de kolommen Date, Amount en Description.':'Use a CSV with Date, Amount and Description columns.'}</p><a href="https://help.bunq.com/articles/how-do-i-export-a-bank-statement" target="_blank" rel="noopener noreferrer">{nl?'bunq uitleg':'bunq instructions'} ↗</a>
          </div>{/if}
        </div></div><p class="statement-range">{#if exportUrl}<a href={exportUrl} target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" aria-label={nl?'Open bunq bankafschrift exporteren voor deze periode (nieuw tabblad)':'Open bunq statement export for this date range (new tab)'}>{statementStart?statementStart+' – ':''}{statementEnd} ↗</a>{:else}{statementStart?statementStart+' – ':''}{statementEnd}{/if}</p><p class="drop-hint">{dragDepth>0?(nl?'Laat los om te controleren':'Drop to review'):(nl?'Sleep je CSV hierheen of kies een bestand.':'Drop your CSV here or choose a file.')}</p></div>
      <div class="upload-action">
        <label class="file-control" class:file-valid={loaded && !problem && !periodCheck.blocking} bind:this={fileControl} for={instance+'-csv'}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/></svg>
          <span>{loaded && !problem && !periodCheck.blocking?(nl?'✓ Datums gecontroleerd · Wijzigen':'✓ Dates checked · Change'):fileName?(nl?'Ander bestand kiezen':'Choose another file'):(nl?'CSV-bestand kiezen':'Choose CSV file')}</span>
          <input id={instance+'-csv'} type="file" aria-invalid={loaded && periodCheck.blocking || problem==='invalid'} disabled={saving} accept=".csv,text/csv" onchange={readFile}/>
        </label>
        <span class="file-name">{fileName || (nl?'bunq CSV · maximaal 2 MB':'bunq CSV · maximum 2 MB')}</span>
      </div>
    </div>
    </div>{/if}
    {#if loaded && !problem && (periodCheck.blocking || periodCheck.fallback)}<PaymentStatementPeriod check={periodCheck} {nl}/>{/if}
    {#if problem}<p class="notice" class:error={problem==='invalid'} role="alert">{problem==='empty'?(nl?'Dit overzicht bevat geen betalingen. Er is niets gewijzigd.':'This statement contains no payments. Nothing changed.'):(nl?'Dit bestand kon niet worden gelezen. Controleer het CSV-formaat en de bedragen.':'This file could not be read. Check the CSV format and amounts.')}</p>{/if}
    {#if feedback?.paymentReviewed!==undefined && !reviewReady}<p class="success" role="status">{nl?'Betaling beoordeeld. Je kunt dit bij de deelnemer ongedaan maken.':'Payment reviewed. You can undo it beside the participant.'}</p>{/if}
    {#if feedback?.paymentUndone!==undefined}<p class="success" role="status">{nl?'Betaalcontrole ongedaan gemaakt.':'Payment review undone.'}</p>{/if}
    {#if feedback?.paymentApproved!==undefined}<p class="success" role="status">{feedback.paymentApproved===0?(nl?'Deze betalingen waren al verwerkt.':'These payments were already processed.'):`${feedback.paymentApproved} ${nl?(feedback.paymentApproved===1?'betaling goedgekeurd.':'betalingen goedgekeurd.'):(feedback.paymentApproved===1?'payment approved.':'payments approved.')}`}</p>{/if}
    {#if feedback?.paymentError}<p class="notice" class:error={feedback.paymentError!=='not_open'} role="alert">{feedback.paymentError==='not_open'?(nl?`Goedkeuren kan vanaf ${reviewDate}. Je kunt het bestand nu al controleren.`:`Approval opens ${reviewDate}. You can review the file now.`):feedback.paymentError==='closed'?(nl?'Deze bijeenkomst is gesloten voor betaalgoedkeuring.':'This dinner is closed for payment approval.'):(nl?'Niet opgeslagen. De gegevens zijn mogelijk gewijzigd. Kies het bestand opnieuw en controleer de matches.':'Not saved. Details may have changed. Choose the file again and review the matches.')}</p>{/if}
    {#if loaded && !problem}
      {#if reviewReady && !reviewExpanded}
        <div class="upload-complete review-complete" role="status"><span class="complete-check" aria-hidden="true">✓</span><div><strong>{nl?'2. Klaar voor bevestiging':'2. Ready to confirm'}</strong><span>{result.matches.length} {nl?'van':'out of'} {rows.length} {nl?'gematcht':'matched'} · {money(result.totalCents)}</span></div><button type="button" class="change-statement" onclick={()=>reviewExpanded=true}>{nl?'Bekijken':'View'}</button></div>
      {:else}<section class="match-section" transition:slide={{duration:motionDuration}} aria-labelledby={instance+'-matches'}>
        <div class="section-heading"><div class="review-heading"><h4 id={instance+'-matches'}>{nl?'2. Controleer de matches':'2. Review the matches'}</h4>
          <div class="review-help" role="group" onmouseleave={()=>reviewHelpOpen=false} onfocusout={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))reviewHelpOpen=false;}}>
            <button type="button" class="help-button" aria-label={nl?'Uitleg betaalcontrole':'Payment review help'} aria-expanded={reviewHelpOpen} aria-controls={instance+'-review-help'} onmouseenter={()=>reviewHelpOpen=true} onfocus={()=>reviewHelpOpen=true} onclick={()=>reviewHelpOpen=true} onkeydown={e=>{if(e.key==='Escape')reviewHelpOpen=false;}}>i</button>
            {#if reviewHelpOpen}<div class="review-tooltip" id={instance+'-review-help'} role="region" aria-label={nl?'Uitleg betaalcontrole':'Payment review help'}><button type="button" class="close-help" aria-label={nl?'Sluiten':'Close'} onclick={()=>reviewHelpOpen=false}>×</button>
              <strong>{nl?'2. Controleer de matches':'2. Review the matches'}</strong><p>{nl?'Referentie én bedrag moeten exact overeenkomen voor een automatische match. Controleer uitzonderingen zelf in bunq en sla elke beoordeling apart op. Gebruik de uitleg bij het probleem voor de juiste actie.':'Both reference and amount must match exactly for an automatic match. Check exceptions in bunq and save each review separately. Follow the help beside the issue for the appropriate action.'}</p>
              <strong>{nl?'Referenties vergelijken':'Comparing references'}</strong>
              <p>{nl?'Exacte matches zijn hieronder groen gemarkeerd in de deelnemerslijst.':'Exact matches are highlighted green in the participant list below.'}</p>
              <p><code>TGV-7K4M-<strong>AB</strong></code><br/>{nl?'De laatste twee letters volgen de reeks AA, AB … AZ, BA … ZZ. Na ZZ begint de reeks opnieuw bij AA; het deel ervoor is willekeurig. Gebruik de letters om snel te zoeken en controleer altijd de hele referentie, betaler en het bedrag in bunq.':'The last two letters follow AA, AB … AZ, BA … ZZ. After ZZ the sequence starts again at AA; the preceding part is random. Use the letters to find bookings quickly, then always check the whole reference, payer and amount in bunq.'}</p>
              <DuplicateRegistrationAdvice {nl}/>
            </div>{/if}
          </div></div><span class="match-total">{result.matches.length} {nl?'van':'out of'} {rows.length} {nl?'gematcht':'matched'} · {money(result.totalCents)}</span></div>
        <p class="review-progress">{result.exceptions.length} {nl?'apart te controleren':'to review separately'}{#if rows.length>result.matches.length+result.exceptions.length} · {rows.length-result.matches.length-result.exceptions.length} {nl?'al verwerkt':'already processed'}{/if}</p>
        {#if result.exceptions.length}
          <div class="exceptions">{#each result.exceptions as item (item.row)}
            {@const source=rows.find(row=>row.row===item.row)!}
            {@const booking=selectedBooking(item)}
            {@const known=current.find(b=>b.reference===source.description || b.bankReference===source.description)}
            {@const unmatched=paymentCandidates(rows,current,event.id,item.row)}
            {@const options=known?[known]:showAllBookings[item.row]?paymentCandidates(rows,current,event.id,item.row,true):unmatched}
            <section class="exception-item">
              <div class="exception-row"><div><div class="issue-titles">{#each paymentReviewIssues(item.reason,source.cents,booking?.expectedCents) as issue}<div class="issue-title"><strong class:issue-heading={['unknown','overpayment','partial','duplicate'].includes(issue)}>{reason(issue)}</strong>{#if issue==='unknown' || issue==='overpayment' || issue==='partial' || issue==='duplicate'}<PaymentIssueHelp {issue} {nl} duplicateBlocked={item.reason==='duplicate' && issue!=='duplicate'}/>{/if}</div>{/each}</div><span>{nl?'CSV-regel':'CSV row'} {item.row}</span></div><strong>{money(source.cents)}</strong></div>
              {#if booking}<div class="amount-comparison"><div><span>{nl?'Verwacht':'Expected'}</span><strong>{money(booking.expectedCents)}</strong></div><div class:amount-different={source.cents!==booking.expectedCents}><span>{nl?'Ontvangen':'Received'}</span><strong>{money(source.cents)}</strong></div></div>{/if}
              {#if ['unknown','partial','overpayment'].includes(item.reason) && BANK_REFERENCE.test(source.description)}
                {#if !known}<div class="reference-line"><span>CSV</span><PaymentReferenceComparison value={source.description} comparison={booking?.reference??options[0]?.reference??''}/></div>{/if}
                {#if !known && unmatched[0] && (unmatched.length===1 || referenceDistance(source.description,unmatched[0].reference)<=3)}
                  <div class="suggestions"><span>{unmatched.length===1?(nl?'Enige ongematchte boeking · controleer in bunq':'Only unmatched booking · check in bunq'):(nl?'Dichtstbijzijnde match · controleer in bunq':'Closest match · check in bunq')}</span><div class="closest-match"><strong>{unmatched[0].fullName || (nl?'Naam niet opgegeven':'Name not provided')}</strong><PaymentReferenceComparison value={unmatched[0].reference} comparison={source.description}/></div></div>
                {/if}
                {#if known}<p class="known-booking"><strong>{known.fullName || (nl?'Naam niet opgegeven':'Name not provided')}</strong></p>{:else}<label class="booking-choice">{nl?'Wie heeft betaald?':'Who made this payment?'}<select disabled={saving} value={booking?.reference??''} onchange={e=>choosePayer(item.row,e.currentTarget.value)}><option value="">{nl?'Selecteer een deelnemer':'Choose a participant'}</option>{#each options as candidate}<option value={candidate.reference}>{candidate.fullName || (nl?'Naam niet opgegeven':'Name not provided')} · {candidate.reference} · {money(candidate.expectedCents)}</option>{/each}</select></label>{#if booking && (isWeakerReferenceMatch(source.description,booking.reference,unmatched[0]?.reference) || isWeakerReferenceMatch(source.description,booking.reference,previousChoices[item.row]))}<p class="weaker-match-warning" role="alert"><strong>{nl?'Minder sterke referentiematch':'Weaker reference match'}</strong><span>{isWeakerReferenceMatch(source.description,booking.reference,previousChoices[item.row])?(nl?'Deze referentie wijkt meer af dan je vorige keuze.':'This reference differs more than your previous selection.'):(nl?'Deze referentie wijkt meer af dan de dichtstbijzijnde suggestie.':'This reference differs more than the closest suggestion.')} {nl?'Controleer de betaler, volledige referentie en het bedrag opnieuw in bunq. Bij twijfel: neem eerst contact op voordat je opslaat.':'Recheck the payer, full reference and amount in bunq. If unsure, contact the participant before saving.'}</span></p>{/if}<div class="candidate-options">{#if !showAllBookings[item.row] && !unmatched.length}<p>{nl?'Geen ongematchte boeking gevonden. Neem contact op met de betaler als je niet zeker weet voor wie dit is.':'No unmatched booking found. Contact the payer if you cannot identify the booking.'}</p>{/if}<button type="button" class="show-all-bookings" disabled={saving} aria-expanded={!!showAllBookings[item.row]} onclick={()=>{showAllBookings[item.row]=!showAllBookings[item.row];choices[item.row]='';previousChoices[item.row]='';}}>{showAllBookings[item.row]?(nl?'Alleen ongematchte boekingen':'Only unmatched bookings'):(nl?'Alle boekingen tonen':'Show all bookings')}</button>{#if showAllBookings[item.row]}<p>{nl?'Hier staan ook boekingen die al bij een andere CSV-regel horen. Controleer die regel eerst voordat je de koppeling wijzigt.':'This includes bookings already referenced by another CSV row. Check that row before changing the assignment.'}</p>{/if}</div>{/if}
                {#if booking && ['pending','review'].includes(booking.state) && !booking.receivedCents}
                  {#if !known}<div class="reference-line"><span>{nl?'Boeking':'Booking'}</span><PaymentReferenceComparison value={booking.reference} comparison={source.description}/></div>{/if}

                  {#if source.cents!==booking.expectedCents}<p class="difference-note">{source.cents>booking.expectedCents?(nl?money(source.cents-booking.expectedCents)+' extra. Niet meegerekend in gangbudgetten; beoordeel een eventuele terugbetaling apart.':money(source.cents-booking.expectedCents)+' extra. Excluded from course budgets; review any refund separately.'):(nl?money(booking.expectedCents-source.cents)+' ontbreekt nog. De reservering wordt nog niet bevestigd.':money(booking.expectedCents-source.cents)+' still due. The reservation will remain unconfirmed.')}</p>{/if}
                  {#key booking.reference}<form method="POST" action={`?event=${encodeURIComponent(event.id)}&/reviewPayment`} use:enhance={manual} class="manual-review">
                    <input type="hidden" name="eventId" value={event.id}/><input type="hidden" name="reference" value={booking.reference}/><input type="hidden" name="bankReference" value={source.description}/><input type="hidden" name="receivedCents" value={source.cents}/><input type="hidden" name="expectedCents" value={booking.expectedCents}/><input type="hidden" name="version" value={booking.version}/>
                    <label class="bank-confirm"><input type="checkbox" name="bankChecked" required/><span>{nl?'Ik heb de betaler, referentie en het ontvangen bedrag in bunq gecontroleerd.':'I checked the payer, reference and received amount in bunq.'}</span></label>
                    <button class="button" disabled={closed || saving || !periodReady}>{source.cents<booking.expectedCents?(nl?'Deelbetaling vastleggen':'Record partial payment'):(nl?'Beoordeelde betaling opslaan':'Save reviewed payment')}</button>
                  </form>{/key}
                {:else if booking}<p>{nl?'Deze boeking heeft al een vastgelegde betaling. Maak de eerdere controle eerst ongedaan bij de deelnemer voordat je deze vervangt.':'This booking already has a recorded payment. Undo its previous review beside the participant before replacing it.'}</p>{:else}<div class="manual-review unselected-review"><p>{nl?'Kies hierboven de betaler na controle in bunq. Bij twijfel: neem eerst contact op.':'Select the payer above after checking bunq. If unsure, contact them first.'}</p><label class="bank-confirm"><input type="checkbox" disabled/><span>{nl?'Ik heb de betaler, referentie en het ontvangen bedrag in bunq gecontroleerd.':'I checked the payer, reference and received amount in bunq.'}</span></label><button type="button" class="button" disabled>{nl?'Beoordeelde betaling opslaan':'Save reviewed payment'}</button></div>{/if}
              {:else}<p>{nl?'Controleer deze regel apart in bunq. Betalingen voor extra gasten, dubbele, uitgaande, andere-dinerregels of onherkenbare referenties kun je hier niet aan websiteboekingen koppelen.':'Review this row separately in bunq. Walk-in, repeated, outgoing, other-dinner or unrecognisable-reference rows cannot be linked to website bookings here.'}</p>{/if}
            </section>{/each}<p>{nl?'Controleer deze regels zelf in bunq. Ze worden niet automatisch goedgekeurd.':'Check these rows in bunq. They will not be approved automatically.'}</p></div>
        {/if}
      </section>{/if}
      {#if result.matches.length}
        <form class="approval-bar" method="POST" action={`?event=${encodeURIComponent(event.id)}&/approvePayments`} use:enhance={approve} aria-busy={saving}>
          <div class="final-heading"><h4>{nl?'3. Bevestig de betalingen':'3. Confirm payments'}</h4><PaymentFlowHelp {nl} step="confirm"/></div><input type="hidden" name="eventId" value={event.id}/><input type="hidden" name="matches" value={JSON.stringify(result.matches)}/>
          <label class="bank-confirm"><input type="checkbox" name="bankChecked" bind:checked required/><span>{nl?'Ik heb deze matches en eventuele uitzonderingen in bunq gecontroleerd.':'I checked these matches and any exceptions in bunq.'}</span></label>
          <button class="button final-confirm" disabled={!allowed || !checked || saving}>{saving?(nl?'Opslaan…':'Saving…'):(nl?`Bevestig ${result.matches.length} gematchte ${result.matches.length===1?"betaling":"betalingen"}`:`Confirm ${result.matches.length} matched ${result.matches.length===1?"payment":"payments"}`)}</button>
        </form>
      {/if}
    {/if}
    {#if closed || early}<p class="timing-note">{closed?(nl?'Deze bijeenkomst is gesloten voor betaalgoedkeuring.':'This dinner is closed for payment approval.'):(nl?`Controleer bij voorkeur op ${reviewDate}, zodat betalingen tot de deadline binnen zijn. Eerder goedkeuren kan; controleer later opnieuw op nieuwe betalingen.`:`Recommended review: ${reviewDate}, after the payment deadline. You can approve earlier; check again later for new payments.`)}</p>{/if}
    {#if budget.retainedCancellationCents}<p class="notice">{nl?'Ontvangen voor geannuleerde boekingen, apart te beoordelen':'Received for cancelled bookings, review separately'}: {money(budget.retainedCancellationCents)}</p>{/if}
    <p class="prototype-note">{nl?'Lokaal prototype · Geen automatische annuleringen, mails of terugbetalingen.':'Local prototype · No automatic cancellations, emails or refunds.'}</p>
  </div>
</details>

<style>
 .upload-section.drag-active{background:#e5efdf;border:2px dashed #3e7046;outline:3px solid #d5e6cf}.payment-panel.help-open{overflow:visible}.upload-copy{position:relative}.upload-heading{display:flex;align-items:center;gap:8px}.upload-heading h4{margin:0}.upload-copy .statement-range{font-size:1.05rem;font-weight:700;color:var(--color-forest);margin-top:10px}.statement-range a{color:inherit;text-decoration:underline;text-underline-offset:4px}.statement-range a:hover{color:#243b29}.upload-copy .drop-hint{margin-top:8px;font-size:.85rem}.export-help{position:static;flex-shrink:0}.help-button{width:26px;height:26px;border:1px solid #8a9b80;border-radius:50%;background:white;color:#314c36;font-weight:700;font-size:.85rem;cursor:help}.help-button:hover,.help-button:focus-visible{background:#e2edde}.export-tooltip{position:absolute;top:34px;left:0;z-index:20;width:310px;max-width:70vw;padding:18px;border:1px solid #b5c5a9;border-radius:10px;background:#fffef9;color:#243b29;box-shadow:0 6px 24px #172a2226;font-size:.85rem;line-height:1.55}.export-help::before{content:"";position:absolute;top:24px;left:0;width:310px;max-width:70vw;height:12px;pointer-events:none;z-index:19}.payment-panel.help-open .export-help::before{pointer-events:auto}.export-tooltip ol{list-style:decimal;padding-left:20px;margin:12px 0}.export-tooltip li+li{margin-top:7px}.export-tooltip p{font-size:.8rem;margin:10px 0}.export-tooltip a{color:#315c39;text-underline-offset:3px}.close-help{float:right;border:0;background:transparent;color:#243b29;font-size:1.2rem;cursor:pointer;margin:-6px -5px 0 8px}

 .exception-item{padding:14px 0;border-top:1px solid #d5bd62}.reference-line{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin:8px 0}.reference-line>span{min-width:60px;font-size:.8rem}.booking-choice{display:grid;gap:7px;margin:14px 0;font-size:.9rem}.booking-choice select{width:100%;min-width:0}.suggestions{display:grid;gap:8px;margin:12px 0}.suggestions>span{font-size:.8rem}.manual-review{display:grid;gap:14px;margin:14px 0}.manual-review .button{justify-self:start}.amount-comparison,.difference-note{font-size:.9rem;line-height:1.6;color:#413913}

  .payment-panel{margin:0 0 24px;border:1px solid var(--color-line);border-radius:14px;background:white;overflow:hidden;scroll-margin-top:24px}
  .payment-panel>summary{display:flex;align-items:center;gap:14px;padding:20px 24px;cursor:pointer;list-style:none}
  .payment-panel>summary::-webkit-details-marker{display:none}.payment-panel>summary:hover{background:#f4f7ef}.payment-panel>summary:focus-visible{outline:2px solid var(--color-forest);outline-offset:-3px}
  .summary-icon{display:grid;place-items:center;flex:0 0 40px;height:40px;border-radius:12px;background:#e4f0e5;color:var(--color-forest);font-size:1.35rem;font-weight:700}
  .summary-heading{display:grid;gap:3px;flex:1;min-width:0}.summary-heading>strong{font-size:1.08rem;color:var(--color-forest)}.summary-heading>span{font-size:.88rem;color:var(--color-inksoft)}
  .pending-chip,.match-total{padding:6px 12px;border-radius:999px;font-size:.85rem;font-weight:700;background:var(--color-paper2);white-space:nowrap}.chevron{width:20px;height:20px;flex-shrink:0}.payment-panel[open]>summary .chevron{transform:rotate(180deg)}
  .payment-body{padding:24px;border-top:1px solid var(--color-line)}
  .upload-section{display:flex;align-items:center;justify-content:space-between;gap:28px;padding:22px;border:1px dashed #c5ccbe;border-radius:12px;background:#fdfcf8}.upload-copy{max-width:640px}h4{font-size:1rem;margin:0 0 9px}p{line-height:1.55}.upload-copy p{font-size:.9rem;color:var(--color-inksoft);margin:0}.upload-action{display:grid;gap:8px;justify-items:center;flex-shrink:0;max-width:100%}
  .file-control{position:relative;display:inline-flex;align-items:center;gap:9px;padding:12px 16px;border:1px solid var(--color-forest);border-radius:7px;background:white;color:var(--color-forest);font-weight:700;cursor:pointer;min-height:44px}.file-control svg{width:20px;height:20px}.file-control:hover{background:#eaf1e7}.file-control:focus-within{outline:2px solid var(--color-forest);outline-offset:3px}.file-control input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.file-name{max-width:240px;font-size:.78rem;color:var(--color-inksoft);overflow-wrap:anywhere;text-align:center}
  .section-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;margin:28px 0 14px}.section-heading h4{margin:0}.match-total{background:#e5f1e7;color:var(--color-forest)} .exceptions{margin-top:18px;padding:18px;background:#fff3c4;color:#433811;border:1px solid #d5bd62;border-radius:10px}.exception-row{display:flex;justify-content:space-between;align-items:start;gap:16px;padding:10px 0;font-size:.88rem}.exception-row>div{display:grid;gap:3px;min-width:0}.exception-row span{overflow-wrap:anywhere}.exception-row div>span,.exceptions p{font-size:.8rem;color:var(--color-inksoft)}.exceptions p{margin:9px 0 0}
  .approval-bar{display:flex;align-items:center;justify-content:space-between;gap:24px;margin-top:24px;padding-top:22px;border-top:1px solid var(--color-line)}.bank-confirm{display:flex;align-items:center;gap:12px;max-width:680px;min-height:44px;font-size:.9rem;line-height:1.5}.bank-confirm input{appearance:auto;width:20px;height:20px;margin:0;flex-shrink:0;accent-color:var(--color-forest)}.approval-bar .button{flex-shrink:0;min-height:46px}.approval-bar button:disabled{opacity:.5;cursor:not-allowed}
  .notice,.success{margin:18px 0 0;padding:14px 16px;border-radius:8px;font-size:.9rem;background:#fff0b3;color:#44380d;border:1px solid #d4b852}.notice.error{background:#fff0f2;color:#8f2545}.success{background:#e5f2e5;color:var(--color-forest)}.timing-note{padding:13px 16px;background:#fff0b3;border:1px solid #d4b852;border-radius:8px;color:#44380d;font-size:.9rem;margin:20px 0 0}.prototype-note{font-size:.76rem;color:var(--color-inksoft);margin:18px 0 0}
  @media(max-width:750px){.upload-section,.approval-bar{align-items:stretch;flex-direction:column}.upload-action{align-self:start;justify-items:start}.file-name{text-align:left}.approval-bar{gap:16px}.section-heading{align-items:start;flex-wrap:wrap}}
  @media(max-width:450px){.payment-panel>summary{padding:16px;gap:10px}.summary-heading>span{display:none}.summary-icon{flex-basis:34px;height:34px}.payment-body{padding:18px 16px}.upload-section{padding:16px;gap:18px}.pending-chip{padding:5px 9px}.summary-heading>strong{font-size:1rem}}
.file-control.file-valid{background:#edf5e9;border-color:#78956b}.exceptions{background:#faf9f2;border-color:#d4d7c9;padding:16px}.exception-item{background:white;border:1px solid #ddd6b8;border-left:4px solid #d5b347;border-radius:10px;padding:18px;margin-top:12px}.exception-row{padding:0 0 10px}.booking-choice select{appearance:auto;min-height:48px;padding:12px;background:#fff;border:1.5px solid #71886b;border-radius:8px;color:#263c2a;cursor:pointer;box-shadow:0 2px 3px #00000008}.booking-choice select:hover:not(:disabled){background:#f0f5eb;border-color:#31573a}.booking-choice select:focus-visible{outline:3px solid #abc79b;outline-offset:2px}.exceptions .known-booking{font-size:1rem;color:#31573a;margin:5px 0 14px}.exception-item .amount-comparison{color:#3c4436;font-size:.9rem}.exception-item .difference-note{background:#fff2ba;padding:10px 12px;border-radius:7px;color:#514213}.manual-review .button{min-height:46px}.manual-review button:disabled{opacity:.45;cursor:not-allowed}@media(max-width:450px){.exceptions{padding:10px}.exception-item{padding:14px}.booking-choice select{font-size:.85rem}.manual-review .button{width:100%;justify-content:center}}
.upload-complete{display:flex;align-items:center;gap:12px;padding:14px 16px;border:1px solid #c0d3b9;background:#f0f6ec;border-radius:12px}.complete-check{display:grid;place-items:center;flex:0 0 32px;height:32px;border-radius:50%;background:#dcebd5;color:#31573a;font-size:1.2rem}.upload-complete>div{display:grid;gap:3px;flex:1;min-width:0}.upload-complete strong{font-size:.9rem;color:#31573a}.upload-complete div>span{font-size:.8rem;color:#4f6148}.change-statement{border:1px solid #a9bea0;background:white;border-radius:8px;min-height:40px;padding:8px 12px;color:#31573a;cursor:pointer;font-size:.82rem}.change-statement:hover{background:#e2edde}.change-statement:focus-visible{outline:2px solid #31573a;outline-offset:3px}@media(max-width:450px){.upload-complete{padding:12px;gap:9px}.upload-complete strong{font-size:.82rem}.change-statement{padding:6px 9px}}
.review-complete{margin-top:12px}.final-confirm::after{content:' →';margin-left:8px}.approval-bar .final-confirm{box-shadow:0 3px 8px #8f25451a}.manual-review .button{background:#fff;color:#31573a;border:1px solid #71886b;box-shadow:none}.manual-review .button:hover:not(:disabled){background:#e8f0e2}.manual-review .button:focus-visible{outline:2px solid #31573a;outline-offset:3px}.approval-bar{flex-wrap:wrap}.approval-bar .final-confirm{white-space:normal;text-align:center}
.match-total{white-space:normal;line-height:1.5}
.review-heading{position:relative;display:flex;align-items:center;gap:8px}.review-help{position:static}.review-tooltip{position:absolute;top:30px;left:0;width:320px;max-width:calc(100vw - 80px);z-index:25;background:#fffef9;color:#243b29;padding:16px;border:1px solid #b5c5a9;border-radius:10px;box-shadow:0 6px 24px #172a2226;font-size:.85rem;line-height:1.55}.review-tooltip p{font-size:.82rem;margin:10px 0}.review-tooltip code strong{background:#ffed9b;padding:1px 3px;text-decoration:underline}.review-progress{font-size:.85rem;margin:0;color:#58654f}.issue-heading{text-decoration:underline;text-underline-offset:3px;text-decoration-color:#9c8035}.match-total{font-variant-numeric:tabular-nums}@media(max-width:600px){.section-heading h4{font-size:.9rem}.match-total{font-size:.78rem;padding:5px 10px}.review-progress{font-size:.78rem}.exception-row{font-size:.82rem}.exceptions p,.exception-item .amount-comparison,.exception-item .difference-note{font-size:.78rem}.manual-review .bank-confirm{font-size:.8rem}.manual-review .button,.final-confirm{font-size:.85rem}.review-tooltip{left:0;right:auto;width:min(300px,calc(100vw - 100px))}.payment-panel:has(.review-tooltip){overflow:visible}}
.exception-item{position:relative}.issue-title{position:static;display:flex;align-items:center;min-height:26px}.payment-panel:has(:global(.issue-help button[aria-expanded=true])){overflow:visible}
.review-tooltip{max-height:min(65dvh,520px);overflow-y:auto}@media(max-width:600px){}
.payment-panel>summary{position:relative}.summary-heading>strong{display:flex;align-items:center}.final-heading{position:relative;display:flex;align-items:center;flex-basis:100%}.final-heading h4{margin:0}.payment-panel:has(:global(.flow-help button[aria-expanded=true])){overflow:visible}@media(max-width:600px){.final-heading h4{font-size:.9rem}}
.review-progress{display:inline-flex;align-items:center;margin:0 0 3px;padding:7px 11px;background:#fff0b3;border:1px solid #d5b755;border-radius:8px;color:#514013;font-weight:700;font-size:.88rem}.closest-match{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:11px 12px;border-left:3px solid #aebfa3;background:#f3f6ef;border-radius:6px;color:#31573a}.closest-match strong{font-size:.9rem}.exception-item .amount-comparison{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:6px 0 15px}.amount-comparison>div{display:grid;gap:3px;padding:10px 12px;background:#f0f4eb;border:1px solid #d6dfcd;border-radius:8px}.amount-comparison span{font-size:.78rem;font-weight:700;color:#4a5a42}.amount-comparison strong{font-size:1.15rem;font-weight:800;font-variant-numeric:tabular-nums;color:#28432d}.amount-comparison .amount-different{background:#fff0c1;border-color:#d6b957}.amount-different strong{color:#7a491b}.unselected-review .bank-confirm{opacity:.55}@media(max-width:600px){.review-progress{font-size:.8rem}.closest-match strong{font-size:.83rem}.amount-comparison>div{padding:8px 10px}.amount-comparison strong{font-size:1.05rem}}
.candidate-options{margin:-5px 0 14px}.show-all-bookings{border:0;background:transparent;color:#31573a;text-decoration:underline;text-underline-offset:3px;padding:5px 0;min-height:36px;font-size:.8rem;cursor:pointer}.show-all-bookings:focus-visible{outline:2px solid #31573a;outline-offset:3px}.candidate-options p{font-size:.78rem;line-height:1.5;margin:5px 0}.show-all-bookings:disabled{opacity:.5;cursor:not-allowed}
.issue-titles{display:flex;flex-wrap:wrap;gap:4px 16px}.issue-title{flex-shrink:0;max-width:100%}
.exceptions .weaker-match-warning{display:grid;gap:4px;padding:12px;margin:10px 0 14px;background:#fff0b3;border:1px solid #d5b755;border-radius:8px;color:#614615;font-size:.82rem;line-height:1.5}.weaker-match-warning strong{font-size:.87rem}@media(max-width:600px){.exceptions .weaker-match-warning{font-size:.78rem}}
</style>
