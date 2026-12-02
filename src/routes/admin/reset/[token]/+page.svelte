<script lang="ts">
  import { getLocaleStore } from '$lib/locale-context';
  let {form}=$props();
  const locale=getLocaleStore();
  let nl=$derived($locale==='nl');
</script>
<svelte:head><title>{nl?'Nieuw wachtwoord':'New password'} — TGV</title><meta name="robots" content="noindex,nofollow" /></svelte:head>
<main class="page-width" style="max-width:560px;padding-block:48px">
  <h1>{nl?'Nieuw wachtwoord':'New password'}</h1>
  {#if form?.invalid}<p class="form-error" role="alert">{nl?'De link is verlopen of al gebruikt, of de wachtwoorden komen niet overeen. Gebruik minimaal 12 tekens.':'The link expired or was already used, or the passwords do not match. Use at least 12 characters.'}</p>{/if}
  <form method="POST" class="form-grid">
    <label class="full">{nl?'Wachtwoord':'Password'}<input type="password" name="password" autocomplete="new-password" minlength="12" maxlength="256" required /></label>
    <label class="full">{nl?'Herhaal wachtwoord':'Repeat password'}<input type="password" name="confirmation" autocomplete="new-password" minlength="12" maxlength="256" required /></label>
    <button class="button">{nl?'Opslaan':'Save'}</button>
  </form>
</main>
