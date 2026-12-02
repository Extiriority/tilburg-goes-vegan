<script lang="ts">let {category='spices'}:{category?:string}=$props();</script>
<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#if category==='spices'}<path d="M8 3h8v4H8zM7 7h10l1 3v10H6V10l1-3Z"/><path d="M10 12h4M10 16h4"/>
  {:else if category==='liquids'||category==='oils'||category==='sauces'}<path d="M10 2h4v5l3 4v10H7V11l3-4V2ZM10 5h4M7 14h10"/>
  {:else if category==='baking'||category==='dry'}<path d="M12 21V4M12 9C6 9 5 5 5 3c5 0 7 3 7 6ZM12 14c6 0 7-4 7-6-5 0-7 3-7 6ZM12 19c-6 0-7-4-7-6 5 0 7 3 7 6Z"/>
  {:else}<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 10h16M4 16h16"/>{/if}
</svg>
