import { expect, it } from 'vitest';
import { deploymentConfig, releaseVersion } from '../scripts/deployment-config.mjs';

it('versions releases by Amsterdam date with a unique run suffix', () => {
  expect(releaseVersion(new Date('2026-12-01T23:30:00Z'), 42)).toBe('2026.12.02.42');
  expect(() => releaseVersion(new Date(), 'bad')).toThrow();
});

it('isolates production resources and blocks launch until approved', () => {
  const env = { CLOUDFLARE_D1_DATABASE_ID: '12345678-1234-1234-1234-123456789abc' };
  expect(() => deploymentConfig('production', env)).toThrow('not yet approved');
  const config = deploymentConfig('production', { ...env, PRODUCTION_READY: 'true' });
  expect(config.workers_dev).toBe(false);
  expect(config.d1_databases[0].database_name).toBe('tgv-production');
  expect(config.routes).toEqual([{ pattern: 'www.tilburggoesvegan.nl', custom_domain: true }]);
  expect(() => deploymentConfig('staging', env)).toThrow('Access');
});
