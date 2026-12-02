<script lang="ts">
  import { onMount } from 'svelte';
  let edge: HTMLDivElement;
  let awake = $state(true);
  onMount(() => {
    const mobile = matchMedia('(max-width: 639px)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, angle = 0, velocity = 0, previousTime = 0, previousY = scrollY;
    let intersecting = true;
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0; angle = 0; velocity = 0; previousTime = 0;
      edge.style.setProperty('--sway', '0deg');
    };
    const tick = (time: number) => {
      const step = previousTime ? Math.min(time - previousTime, 32) / 16.67 : 1;
      previousTime = time;
      velocity = (velocity - angle * .09 * step) * Math.pow(.78, step);
      angle = Math.max(-10, Math.min(10, angle + velocity * step));
      edge.style.setProperty('--sway', `${angle}deg`);
      if (Math.abs(angle) + Math.abs(velocity) > .01) frame = requestAnimationFrame(tick);
      else reset();
    };
    const scroll = () => {
      const delta = scrollY - previousY;
      previousY = scrollY;
      if (!awake || mobile.matches || reduced.matches) return;
      velocity += Math.max(-2, Math.min(2, delta * .05));
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const visibility = () => { awake = intersecting && !document.hidden; if (!awake) reset(); };
    const observer = new IntersectionObserver(([entry]) => { intersecting = entry.isIntersecting; visibility(); });
    observer.observe(edge);
    window.addEventListener('scroll', scroll, {passive:true});
    document.addEventListener('visibilitychange', visibility);
    mobile.addEventListener('change', reset);
    reduced.addEventListener('change', reset);
    return () => {
      reset(); observer.disconnect();
      window.removeEventListener('scroll', scroll);
      document.removeEventListener('visibilitychange', visibility);
      mobile.removeEventListener('change', reset);
      reduced.removeEventListener('change', reset);
    };
  });
</script>

<div class="botanical-edge" class:awake bind:this={edge} aria-hidden="true">
  <svg class="ground" viewBox="0 0 1440 28" preserveAspectRatio="none" focusable="false">
    <path d="M0 15 C180 28 280 3 470 14 S740 26 930 13 S1230 7 1440 16 V28 H0Z" />
  </svg>
  {#each ['first', 'middle', 'last'] as position}
    <svg class="sprout {position}" viewBox="0 0 64 72" focusable="false">
      <g class="growth">
        <path class="stem" d="M32 72 V36" />
        <path d="M32 43 C12 44 3 32 3 17 C22 17 33 25 32 43Z M32 36 C31 16 43 5 61 5 C61 24 50 36 32 36Z" />
      </g>
    </svg>
  {/each}
</div>

<style>
  .botanical-edge { position: absolute; inset: auto 0 -1px; height: 96px; color: var(--color-paper); pointer-events: none; }
  svg { position: absolute; display: block; fill: currentColor; }
  .ground { bottom: 0; width: 100%; height: 28px; }
  .sprout { bottom: 4px; width: 78px; height: 88px; overflow: visible; }
  .growth { transform-origin: 32px 72px; transform: rotate(var(--sway, 0deg)); }
  .stem { fill: none; stroke: currentColor; stroke-width: 4; stroke-linecap: round; }
  .first { left: 12%; transform: rotate(-12deg); }
  .middle { left: 49%; width: 60px; height: 68px; transform: rotate(15deg); }
  .last { right: 10%; transform: scaleX(-1) rotate(-5deg); }
  @media (max-width: 639px) {
    .first { left: 9%; width: 62px; height: 70px; }
    .middle { display: none; }
    .last { right: 8%; width: 54px; height: 61px; }
    .growth { animation: sway 3.8s ease-in-out infinite; animation-play-state: paused; }
    .awake .growth { animation-play-state: running; }
    .last .growth { animation-duration: 4.5s; animation-delay: -1.7s; }
  }
  @keyframes sway { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(6deg); } }
  @media (prefers-reduced-motion: reduce) { .growth { animation: none; transform: none; } }
</style>
