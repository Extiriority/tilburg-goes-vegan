<script lang="ts">
  let { nl } = $props<{ nl: boolean }>();
</script>

<aside class="supporters" aria-label={nl ? 'Mogelijk gemaakt door' : 'Supported by'}>
  <div class="page-width supporters-inner">
    <p>
      {nl
        ? 'Tilburg Goes Vegan is mede mogelijk gemaakt door'
        : 'Tilburg Goes Vegan is supported by'} <a href="https://nextup.nl/">Next Up</a>
      {nl ? 'en' : 'and'} <a href="https://www.r-newt.nl/">R-newt</a>.
    </p>
    <div class="supporter-logos">
      <a href="https://nextup.nl/" aria-label="Next Up"
        ><img
          class="next-up"
          src="/img/supporters/next-up.png"
          alt="Next Up"
          width="200"
          height="94"
          loading="lazy"
        /></a
      >
      <a href="https://www.r-newt.nl/" aria-label="R-newt"
        ><img
          class="r-newt"
          src="/img/supporters/r-newt.png"
          alt="R-newt"
          width="45"
          height="90"
          loading="lazy"
        /></a
      >
    </div>
    <p class="site-credit">
      {nl ? 'Website door' : 'Website by'} <a href="https://giang.dev/">giang.dev</a>
    </p>
  </div>
</aside>

<style>
  .supporters {
    background: white;
    border-top: 1px solid var(--color-line);
    padding-block: 28px;
  }
  .supporters-inner {
    text-align: center;
  }
  p {
    margin: 0;
    color: var(--color-inksoft);
    font-size: 0.95rem;
  }
  p a {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .supporter-logos {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 40px;
    margin-block: 22px;
  }
  .supporter-logos a {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 96px;
  }
  img {
    object-fit: contain;
    height: auto;
  }
  .next-up {
    width: 200px;
  }
  .r-newt {
    width: 45px;
  }
  .site-credit {
    font-size: 0.8rem;
  }
  @media (max-width: 500px) {
    .supporters {
      padding-bottom: 100px;
    }
    .supporter-logos {
      gap: 28px;
    }
    .next-up {
      width: 170px;
    }
  }
</style>
