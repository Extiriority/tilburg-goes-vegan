export function productionEnabled(env: App.Platform['env'] | undefined) {
  return env?.APP_ENV === 'production' && env.PRODUCTION_ENABLED === 'true' &&
    env.PUBLIC_SITE_ORIGIN === 'https://www.tilburggoesvegan.nl';
}

export function adminEnabled(env: App.Platform['env'] | undefined, stagingAccess = false) {
  return import.meta.env.DEV || stagingAccess || productionEnabled(env);
}
