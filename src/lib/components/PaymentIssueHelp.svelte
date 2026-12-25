<script lang="ts">
  import DuplicateRegistrationAdvice from './DuplicateRegistrationAdvice.svelte';
  let {issue,nl,duplicateBlocked=false}:{duplicateBlocked?:boolean;issue:'unknown'|'overpayment'|'partial'|'duplicate';nl:boolean}=$props();
  let open=$state(false);
  const id=$props.id();
  const copy={
    unknown:[
      ['Check','Controleer','Compare the highlighted reference, payer and amount in bunq. The last two letters help you find the booking.','Vergelijk de gemarkeerde referentie, betaler en het bedrag in bunq. De laatste twee letters helpen je zoeken.'],
      ['Action','Actie','Select the correct payer and save the reviewed payment.','Kies de juiste betaler en sla de beoordeelde betaling op.'],
      ['Unsure?','Twijfel?','If names differ or several bookings look plausible, contact the participant before saving.','Verschilt de naam of lijken meerdere boekingen mogelijk? Neem contact op voordat je opslaat.'],
    ],
    overpayment:[
      ['Check','Controleer','More was received than expected. Verify the amount in bunq.','Er is meer ontvangen dan verwacht. Controleer het bedrag in bunq.'],
      ['Action','Actie','Save the reviewed payment. The excess stays outside course budgets.','Sla de beoordeelde betaling op. Het extra bedrag telt niet mee voor gangbudgetten.'],
      ['Refund','Terugbetalen','Contact the participant to agree any manual refund in bunq.','Spreek met de deelnemer een eventuele handmatige terugbetaling in bunq af.'],
    ],
    partial:[
      ['Check','Controleer','Less was received than expected. Verify the amount in bunq.','Er is minder ontvangen dan verwacht. Controleer het bedrag in bunq.'],
      ['Action','Actie','Choose “Record partial payment” and keep the reservation unconfirmed.','Kies ‘Deelbetaling vastleggen’ en laat de reservering onbevestigd.'],
      ['Late review','Late controle','Do not ask for a top-up now. Contact the participant and arrange a manual refund of the received amount. Cancellation is not automatic.','Vraag nu niet meer om bij te betalen. Neem contact op en regel handmatig terugbetaling van het ontvangen bedrag. Annulering gebeurt niet automatisch.'],
    ],
    duplicate:[
      ['Check','Controleer','The reference appears several times. Compare transactions in bunq; this alone does not prove double payment.','De referentie komt vaker voor. Vergelijk transacties in bunq; dit bewijst nog geen dubbele betaling.'],
      ['Repeated CSV row','Dubbele CSV-regel','If the same transaction was exported twice, export a clean statement and upload it again.','Staat dezelfde transactie dubbel in het bestand? Exporteer een schoon overzicht en upload opnieuw.'],
      ['Real transfers','Echte betalingen','Ask the participant what each transfer covers. Agree a manual refund if one was accidental. Never count one booking twice.','Vraag waarvoor elke betaling is. Spreek een handmatige terugbetaling af als één per ongeluk was. Tel één boeking nooit dubbel.'],
      ['Split payments','Deelbetalingen','Genuine partial transfers are not combined automatically. Leave them flagged for manual handling.','Echte deelbetalingen worden niet automatisch opgeteld. Laat ze apart staan voor handmatige afhandeling.'],
    ],
  };
  let sections=$derived(duplicateBlocked?[copy[issue][0],['Action','Actie','Resolve the repeated-reference issue first. This row cannot be saved individually here. Check all related transfers in bunq before handling the amount difference.','Los eerst de dubbele referentie op. Deze regel kan hier niet afzonderlijk worden opgeslagen. Controleer alle bijbehorende betalingen in bunq voordat je het bedragverschil afhandelt.']]:copy[issue]);
</script>
<span class="issue-help" role="group" onmouseleave={()=>open=false} onfocusout={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))open=false;}}>
  <button type="button" class="info" aria-label={nl?'Wat moet ik doen?':'What should I do?'} aria-expanded={open} aria-controls={id} onmouseenter={()=>open=true} onfocus={()=>open=true} onclick={()=>open=true} onkeydown={e=>{if(e.key==='Escape')open=false;}}>i</button>
  {#if open}<span class="tip" id={id} role="region" aria-label={nl?'Wat moet ik doen?':'What should I do?'}><button type="button" class="close" aria-label={nl?'Sluiten':'Close'} onclick={()=>open=false}>×</button><strong>{nl?'Wat moet ik doen?':'What should I do?'}</strong><dl>{#each sections as section}<div><dt>{section[nl?1:0]}</dt><dd>{section[nl?3:2]}</dd></div>{/each}</dl>{#if issue==='duplicate'}<DuplicateRegistrationAdvice {nl}/>{/if}</span>{/if}
</span>
<style>
  .issue-help{display:inline-flex;vertical-align:middle;margin-left:7px}.info{display:grid;place-items:center;width:25px;height:25px;border:1px solid #9aab8f;border-radius:50%;background:white;color:#31573a;font-size:.8rem;font-weight:600;cursor:help}.info:hover{background:#e8f0e2}.info:focus-visible{outline:2px solid #31573a;outline-offset:3px}.tip{position:absolute;left:12px;top:50px;z-index:30;width:320px;max-width:calc(100% - 24px);padding:15px;background:#fffef9;color:#243b29;border:1px solid #b5c5a9;border-radius:10px;box-shadow:0 6px 24px #172a2226;font-size:.82rem;line-height:1.55}.tip{max-height:min(65dvh,480px);overflow-y:auto}.tip dl{margin:10px 0 0}.tip dl>div+div{margin-top:9px;padding-top:8px;border-top:1px solid #e6eadf}.tip dt{font-weight:700;font-size:.78rem;color:#31573a}.tip dd{margin:3px 0 0;font-size:.8rem;line-height:1.5}.close{float:right;border:0;background:transparent;color:#31573a;font-size:1.2rem;cursor:pointer;margin:-4px -3px 0 7px}@media(max-width:600px){.tip{font-size:.78rem}}
</style>
