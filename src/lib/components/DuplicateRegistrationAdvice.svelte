<script lang="ts">
  let {nl}:{nl:boolean}=$props();
</script>
<details class="duplicate-advice">
  <summary>{nl?'Misschien dubbel aangemeld?':'Possibly registered twice?'}</summary>
  <p>{nl?'Verschillende boekingen hebben verschillende referenties en kunnen daardoor allebei normaal matchen. Dezelfde naam is geen bewijs: vraag of het om dezelfde plek of verschillende gasten gaat.':'Separate bookings have separate references, so both can match normally. The same name is not proof: ask whether they cover the same place or different guests.'}</p>
  <ul>
    <li><strong>{nl?'Eén betaald:':'One paid:'}</strong> {nl?'Behoud de bedoelde, betaalde boeking. Bevestig de ongebruikte onbetaalde boeking niet en regel annulering met de organisatoren.':'Keep the intended, paid booking. Do not confirm the unused unpaid booking; arrange its cancellation with the organizers.'}</li>
    <li><strong>{nl?'Beide betaald:':'Both paid:'}</strong> {nl?'Controleer eerst of het echt één plek betreft. Spreek dan een handmatige terugbetaling van de extra betaling af in bunq en regel annulering van de overbodige boeking.':'First verify they cover just one place. Then agree a manual refund of the extra payment in bunq and arrange cancellation of the redundant booking.'}</li>
  </ul>
  <p>{nl?'Voeg betalingen niet zomaar samen of verplaats ze niet naar een andere referentie. Controleer elke boeking en betaling apart. Dit gebeurt niet automatisch.':'Do not simply combine payments or move them to another reference. Check each booking and payment separately. This is not automatic.'}</p>
</details>
<style>
  .duplicate-advice{border-top:1px solid #dce4d4;margin-top:12px;padding-top:10px;font-size:.8rem;line-height:1.5}.duplicate-advice summary{font-weight:700;color:#31573a;cursor:pointer;min-height:32px;align-content:center}.duplicate-advice p{font-size:inherit;margin:8px 0}.duplicate-advice ul{padding-left:17px;list-style:disc}.duplicate-advice li+li{margin-top:8px}@media(max-width:600px){.duplicate-advice{font-size:.76rem}}
</style>
