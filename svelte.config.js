import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
const stagingBuild = process.env.TGV_STAGING_BUILD === '1';
const deployConfig = process.env.TGV_DEPLOY_CONFIG;

export default {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter(deployConfig ? { config: deployConfig } : stagingBuild ? { config: 'wrangler.staging.local.jsonc' } : undefined)
  }
};
