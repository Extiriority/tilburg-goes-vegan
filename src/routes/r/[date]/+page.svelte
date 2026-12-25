<script lang="ts">
  import RegistrationForm from '$lib/components/RegistrationForm.svelte';
  import {getLocaleStore} from '$lib/locale-context';
  let {data,form}=$props();
  const locale=getLocaleStore();
  let date=$derived(new Intl.DateTimeFormat($locale==='nl'?'nl-NL':'en-GB',{timeZone:'Europe/Amsterdam',day:'numeric',month:'long',year:'numeric'}).format(data.dinner.startsAt));
  let weekday=$derived(new Intl.DateTimeFormat($locale==='nl'?'nl-NL':'en-GB',{timeZone:'Europe/Amsterdam',weekday:'long'}).format(data.dinner.startsAt));
  let time=$derived(new Intl.DateTimeFormat($locale==='nl'?'nl-NL':'en-GB',{timeZone:'Europe/Amsterdam',hour:'2-digit',minute:'2-digit'}).format(data.dinner.startsAt));
</script>
<svelte:head><title>{date} — Tilburg Goes Vegan</title><meta name="robots" content="noindex,nofollow"/></svelte:head>
<main id="main" class="page-width quick-signup">
  <RegistrationForm quickDetails={{date,weekday,time,venue:data.dinner.venue}} ready={data.registrationReady} submissionToken={data.submissionToken} formGuard={data.formGuard} gatherings={data.gatherings} fixedEventId={data.dinner.id} error={form?.registrationError} fields={form?.registrationFields}/>
  <p class="full-overview"><a href={`/${$locale}/?gathering=${data.dinner.id}#join`}>{$locale==='nl'?'Alle informatie over het diner':'All dinner information'} →</a></p>
</main>
<style>.quick-signup{max-width:560px;padding-block:22px 40px}.full-overview{text-align:center;margin-top:20px;font-size:.88rem}@media(max-width:600px){.quick-signup{width:100%;padding:0 0 16px;min-height:calc(100svh - 64px)}.full-overview{margin:12px 20px}}</style>
