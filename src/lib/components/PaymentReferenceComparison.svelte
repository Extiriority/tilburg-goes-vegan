<script lang="ts">
  import {referenceCharacters} from '$lib/payment-reference-review';
  let {value,comparison}:{value:string;comparison:string}=$props();
  let characters=$derived(referenceCharacters(value,comparison));
</script>
<code aria-label={value}>{#each characters as part}<span class:matching={part.matched} class:different={!part.matched}>{part.character}</span>{/each}</code>
<style>code{font:600 .85rem/1.8 monospace;letter-spacing:.04em;overflow-wrap:anywhere;white-space:normal}.matching{background:#dcebdd;color:#233f29}.different{background:#f9dbe5;color:#721b3d;text-decoration:underline;text-underline-offset:3px}span{padding-block:3px}</style>
