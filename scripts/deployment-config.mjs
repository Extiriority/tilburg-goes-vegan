import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

/** @param {Date} date @param {string | number | undefined} runNumber */
export function releaseVersion(date, runNumber) {
  if (!/^\d+$/.test(String(runNumber)) || Number(runNumber) < 1) throw new Error('Invalid release number');
  const day = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date).replaceAll('-', '.');
  return `${day}.${runNumber}`;
}

/** @param {string} target @param {Record<string, string | undefined>} env */
export function deploymentConfig(target, env) {
  if (!['staging', 'production'].includes(target)) throw new Error('Invalid deployment target');
  const production = target === 'production';
  if (production && env.PRODUCTION_READY !== 'true') {
    throw new Error('Production launch requirements are not yet approved; see docs/DEPLOYMENT.md');
  }
  if (!/^[a-f0-9-]{36}$/.test(env.CLOUDFLARE_D1_DATABASE_ID ?? '')) throw new Error('Missing D1 database UUID');
  const config = {
    $schema: 'node_modules/wrangler/config-schema.json',
    name: production ? 'tilburg-goes-vegan' : 'tilburg-goes-vegan-staging',
    main: '.svelte-kit/cloudflare-release/_worker.js',
    compatibility_date: '2026-10-14', compatibility_flags: ['nodejs_compat'],
    workers_dev: !production, preview_urls: false,
    routes: production ? [{ pattern: 'www.tilburggoesvegan.nl', custom_domain: true }] : [],
    assets: { directory: '.svelte-kit/cloudflare-release', binding: 'ASSETS' },
    vars: { APP_ENV: target, REGISTRATION_ENABLED: 'true', PUBLIC_SITE_ORIGIN: 'https://www.tilburggoesvegan.nl', ...(production ? {PRODUCTION_ENABLED:'true'} : {}) },
    d1_databases: [{ binding: 'DB', database_name: `tgv-${target}`, database_id: env.CLOUDFLARE_D1_DATABASE_ID, migrations_dir: 'drizzle' }],
    r2_buckets: [{ binding: 'MEDIA', bucket_name: `tgv-media-${target}`, jurisdiction: 'eu' }],
  };
  if (!production) {
    if (!/^https:\/\/tilburg-goes-vegan-staging\.[a-z0-9-]+\.workers\.dev$/.test(env.STAGING_ORIGIN ?? '') ||
        !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.ACCESS_ISSUER ?? '') ||
        !/^[a-f0-9]{64}$/.test(env.ACCESS_AUDIENCE ?? '')) throw new Error('Missing staging Access configuration');
    Object.assign(config.vars, { STAGING_ORIGIN: env.STAGING_ORIGIN, ACCESS_ISSUER: env.ACCESS_ISSUER, ACCESS_AUDIENCE: env.ACCESS_AUDIENCE });
  }
  return config;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await writeFile('wrangler.release.local.jsonc', JSON.stringify(deploymentConfig(process.argv[2] ?? '', process.env), null, 2));
  if (process.argv[2] === 'production') {
    const config=deploymentConfig('production',process.env);
    await writeFile('wrangler.operations.local.jsonc',JSON.stringify({
      $schema:config.$schema,name:'tilburg-goes-vegan-operations',main:'src/lib/server/production-worker.ts',
      compatibility_date:config.compatibility_date,compatibility_flags:config.compatibility_flags,
      workers_dev:false,preview_urls:false,d1_databases:config.d1_databases,
      vars:{APP_ENV:'production',PRODUCTION_ENABLED:'true'},triggers:{crons:['* * * * *']},
    },null,2));
  }
  if (process.env.GITHUB_OUTPUT) {
    const { appendFile } = await import('node:fs/promises');
    await appendFile(process.env.GITHUB_OUTPUT, `version=${releaseVersion(new Date(), process.env.GITHUB_RUN_NUMBER)}\n`);
  }
}
