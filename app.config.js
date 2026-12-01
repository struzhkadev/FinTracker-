const fs = require('node:fs');
const path = require('node:path');

const appJson = require('./app.json');

function readGoogleWebClientId() {
  const filePath = path.join(__dirname, 'google-services.json');
  if (!fs.existsSync(filePath)) return '';

  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const pkg = appJson.expo?.android?.package;
    const clients = Array.isArray(raw?.client) ? raw.client : [];
    const matched =
      clients.find((c) => c?.client_info?.android_client_info?.package_name === pkg) ??
      clients[0];
    const oauthClients = Array.isArray(matched?.oauth_client) ? matched.oauth_client : [];
    const webClient = oauthClients.find((c) => c?.client_type === 3);
    return typeof webClient?.client_id === 'string' ? webClient.client_id : '';
  } catch {
    return '';
  }
}

module.exports = () => ({
  ...appJson,
  expo: {
    ...appJson.expo,
    extra: {
      ...(appJson.expo?.extra ?? {}),
      googleWebClientId: readGoogleWebClientId(),
    },
  },
});
