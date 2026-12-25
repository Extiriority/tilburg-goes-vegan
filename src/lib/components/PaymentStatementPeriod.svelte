<script lang="ts">
  import type {checkStatementPeriod,PeriodIssue} from '$lib/payment-statement-period';
  let {check,nl}:{check:ReturnType<typeof checkStatementPeriod>;nl:boolean}=$props();
  let formatter=$derived(new Intl.DateTimeFormat(nl?'nl-NL':'en-GB',{timeZone:'Europe/Amsterdam',day:'numeric',month:'short',year:'numeric'}));
  const date=(value:string)=>formatter.format(Date.parse(value+'T12:00:00Z'));
  const range=(value:{from:string|null;to:string})=>value.from?(value.from===value.to?date(value.to):date(value.from)+' – '+date(value.to)):date(value.to);
  const message=(issue:PeriodIssue)=>({
    filename_missing:check.fallback?(nl?'De bestandsnaam heeft een onbekend formaat. De CSV-inhoud en transactiedatums passen bij deze periode.':'The filename format is unrecognised. The CSV content and transaction dates are consistent with this period.'):(nl?'De bestandsnaam heeft een onbekend formaat. Controleer de onderstaande problemen in de CSV-inhoud.':'The filename format is unrecognised. Check the CSV content problems below.'),
    filename_invalid:nl?'De datums in de bestandsnaam zijn ongeldig of staan in de verkeerde volgorde.':'The filename dates are invalid or reversed.',
    incomplete:nl?'De export mist mogelijk dagen uit de benodigde periode.':'The export may be missing days from the required period.',
    broader:nl?'De export bevat een ruimere periode dan dit diner.':'The export covers a wider period than this dinner.',
    unknown_opening:nl?'De begindatum is niet beschikbaar. Controleer de exportperiode in bunq.':'The opening date is unavailable. Check the export period in bunq.',
    not_open_yet:nl?'De aanmelding voor dit diner is nog niet geopend.':'Registration for this dinner has not opened yet.',
    unreadable_dates:nl?`Onleesbare transactiedatums: ${check.unreadableRows.length} regel(s).`:`Unreadable transaction dates: ${check.unreadableRows.length} row(s).`,
    outside_filename:nl?`${check.outsideFilename.length} transactiedatum(s) vallen buiten de periode in de bestandsnaam.`:`${check.outsideFilename.length} transaction date(s) fall outside the filename period.`,
    outside_dinner:nl?`${check.outsideDinner.length} transactiedatum(s) vallen buiten de periode van dit diner.`:`${check.outsideDinner.length} transaction date(s) fall outside this dinner's period.`,
    future_dates:nl?`${check.futureRows.length} transactiedatum(s) liggen in de toekomst.`:`${check.futureRows.length} transaction date(s) are in the future.`,
    no_dates:nl?'Het bestand bevat geen leesbare transactiedatums.':'The file contains no readable transaction dates.',
  }[issue]);
</script>
<section class="period-check" class:period-error={check.blocking} class:period-warning={check.fallback} role={check.blocking?'alert':'status'} aria-label={nl?'Controle exportperiode':'Export period check'}>
  <strong>{check.blocking?(nl?'Dit bestand kan niet worden gebruikt':'This file cannot be used'):check.fallback?(nl?'CSV-inhoud gecontroleerd':'CSV content checked'):(nl?'Exportdatums komen overeen':'Export dates match')}</strong>
    <dl><div><dt>{nl?'Verwacht':'Expected'}</dt><dd>{range(check.required)}</dd></div><div><dt>{nl?'Gevonden':'Found'}</dt><dd>{check.declared?range(check.declared):(nl?'Geen herkenbare periode in de bestandsnaam':'No recognisable filename period')}</dd></div>{#if check.observed && check.issues.length}<div><dt>{nl?'Transactiedatums':'Transaction dates'}</dt><dd>{range(check.observed)}</dd></div>{/if}</dl>
  {#if check.issues.length}
    <ul>{#each check.issues as issue}<li>{message(issue)}</li>{/each}</ul>
  {/if}
  {#if check.blocking}<p>{nl?'Exporteer de exacte periode hierboven en kies het nieuwe bestand. Goedkeuren blijft geblokkeerd.':'Export the exact period above and choose the new file. Approval stays blocked.'}</p>{/if}
</section>
<style>
  .period-check{padding:15px 17px;margin-top:18px;border:1px solid #b5cbb0;border-radius:9px;background:#edf5e9;color:#28432d;font-size:.88rem;line-height:1.55}.period-warning{background:#fff0b3;border-color:#c5a345;color:#44380d}.period-error{background:#fff0f2;border-color:#bf4666;color:#8f2545}.period-check strong{font-size:.95rem}dl{margin:12px 0}dl>div{display:flex;justify-content:space-between;gap:14px;padding-block:3px}dt{font-size:.8rem}dd{margin:0;text-align:right;font-weight:600}ul{list-style:disc;padding-left:19px;margin:12px 0}li+li{margin-top:5px}.period-check p{font-size:.8rem;margin:10px 0 0}@media(max-width:500px){dl>div{display:block;margin-bottom:8px}dd{text-align:left}}
</style>
