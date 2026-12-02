<script lang="ts">
  import {getLocaleStore} from '$lib/locale-context';
  let {data,form}=$props();
  const locale=getLocaleStore();
  let nl=$derived($locale==='nl');
</script>
<h1>{nl?'E-mailproblemen':'Email failures'}</h1>
<p>{nl?'Controleer bij onzekere bezorging eerst de Mailgun-logboeken om dubbele e-mails te voorkomen.':'For uncertain delivery, check Mailgun logs before retrying to avoid duplicate emails.'}</p>
{#if form?.invalid}<p role="alert">{nl?'Bevestig de controle voordat je opnieuw probeert.':'Confirm the check before retrying.'}</p>{/if}
{#each data.messages as message}
  <article class="card" style="padding:16px;margin-block:12px">
    <p>{message.template} · {message.attempts} {nl?'pogingen':'attempts'} · {message.outcome??'uncertain'}</p>
    <form method="POST" action="?/retry">
      <input type="hidden" name="id" value={message.id} />
      <label><input type="checkbox" name="acknowledge" required /> {nl?'Ik heb gecontroleerd dat opnieuw versturen nodig is.':'I checked that sending again is necessary.'}</label>
      <button class="button" style="margin-top:12px">{nl?'Opnieuw proberen':'Retry'}</button>
    </form>
  </article>
{:else}<p>{nl?'Geen mislukte e-mails.':'No failed emails.'}</p>{/each}
