<script lang="ts">
  import { getLocaleStore } from '$lib/locale-context';
  let {form}=$props();
  const locale=getLocaleStore();
  let nl=$derived($locale==='nl');
</script>
<svelte:head><title>{nl?'Wachtwoord vergeten':'Forgot password'} — TGV</title><meta name="robots" content="noindex,nofollow" /></svelte:head>
<main class="page-width" style="max-width:560px;padding-block:48px">
  <h1>{nl?'Wachtwoord vergeten':'Forgot password'}</h1>
  {#if form?.requested}<p role="status">{nl?'Als dit het beheerdersadres is, ontvang je een link om je wachtwoord opnieuw in te stellen.':'If this is the organizer address, you will receive a password reset link.'}</p>{:else}
    <form method="POST" class="form-grid"><label class="full">Email<input name="email" type="email" autocomplete="username" required maxlength="254" /></label><button class="button">{nl?'Stuur link':'Send link'}</button></form>
  {/if}
  <p><a href="/admin/login">{nl?'Terug naar aanmelden':'Back to login'}</a></p>
</main>
