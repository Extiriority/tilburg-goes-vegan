<script lang="ts">
  import { faq } from '$lib/faq';
  import { getLocaleStore } from '$lib/locale-context';
  const locale = getLocaleStore();
  let nl = $derived($locale === 'nl');
</script>

<main class="page-width journal-page">
  <a href={'/' + $locale + '/'}>← Tilburg Goes Vegan</a>
  <p class="eyebrow">{nl ? 'Goed om te weten' : 'Good to know'}</p>
  <h1 class="section-title">
    {nl ? 'Een plek aan tafel, geen afhaalmaaltijd' : 'A place at the table, not a takeaway'}
  </h1>
  <p class="section-intro">
    {nl
      ? 'Samen eten, mensen ontmoeten en genieten van plantaardig eten. Zo werkt onze communityavond.'
      : 'Shared food, new connections and a plant-based dinner. Here is how our community evening works.'}
  </p>
  <div class="faq-list">
    {#each faq[$locale] as [question, answer]}<details>
        <summary>{question}</summary>
        <p>{answer}</p>
      </details>{/each}
  </div>
  <a class="button" href={'/' + $locale + '/#join'}>{nl ? 'Schuif aan' : 'Join the table'}</a>
</main>
