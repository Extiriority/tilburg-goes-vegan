export function stagingMailgunSettings(username: string | undefined) {
  if (!username) return null;
  if (/^postmaster@sandbox[a-z0-9]+\.mailgun\.org$/.test(username)) {
    return { host: 'smtp.mailgun.org', from: { name: 'Tilburg Goes Vegan', address: username }, replyTo: 'tilburg@goesvegan.nl' };
  }
  if (username === 'noregt@mailgun.tilburggoesvegan.nl') {
    return { host: 'smtp.eu.mailgun.org', from: { name: 'Tilburg Goes Vegan', address: 'hallo@mailgun.tilburggoesvegan.nl' }, replyTo: 'tilburg@goesvegan.nl' };
  }
  return null;
}
