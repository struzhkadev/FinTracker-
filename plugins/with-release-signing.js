// Keeps release signing reproducible across 'expo prebuild --clean'; falls back
// to debug signing if credentials/keystore.properties is missing.
const fs = require('node:fs');
const path = require('node:path');

const { withAppBuildGradle } = require('@expo/config-plugins');

const MARKER = 'fintrackerRelease';
const PROPERTIES_FILE = path.join('credentials', 'keystore.properties');

function readProperties(file) {
  const result = {};

  for (const rawLine of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || !line.includes('=')) continue;

    const separator = line.indexOf('=');
    result[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
  }

  return result;
}

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') {
      throw new Error('with-release-signing: only Groovy build.gradle is supported.');
    }

    const projectRoot = cfg.modRequest.projectRoot;
    const propertiesFile = path.join(projectRoot, PROPERTIES_FILE);

    if (!fs.existsSync(propertiesFile)) {
      console.warn(
        `[with-release-signing] missing ${PROPERTIES_FILE}: release build will use debug signing.`,
      );
      return cfg;
    }

    let { contents } = cfg.modResults;

    // Idempotency guard for repeated prebuild runs.
    if (contents.includes(`signingConfigs.${MARKER}`)) return cfg;

    const props = readProperties(propertiesFile);
    const required = ['storeFile', 'storePassword', 'keyAlias', 'keyPassword'];
    const missing = required.filter((key) => !props[key]);

    if (missing.length > 0) {
      throw new Error(
        `with-release-signing: missing fields in ${PROPERTIES_FILE}: ${missing.join(', ')}`,
      );
    }

    const signingConfig = [
      `signingConfigs {`,
      `        ${MARKER} {`,
      `            def keystorePropertiesFile = file('../../credentials/keystore.properties')`,
      `            def keystoreProps = new Properties()`,
      `            keystorePropertiesFile.withInputStream { keystoreProps.load(it) }`,
      `            storeFile file(keystoreProps.getProperty('storeFile'))`,
      `            storePassword keystoreProps.getProperty('storePassword')`,
      `            keyAlias keystoreProps.getProperty('keyAlias')`,
      `            keyPassword keystoreProps.getProperty('keyPassword')`,
      `        }`,
    ].join('\n');

    const nextWithBlock = contents.replace(/signingConfigs\s*\{/, signingConfig);
    if (nextWithBlock === contents) {
      throw new Error('with-release-signing: could not find signingConfigs block in build.gradle.');
    }

    const nextWithRelease = nextWithBlock.replace(
      /(release\s*\{[\s\S]*?)signingConfig\s*(?:=\s*)?signingConfigs\.debug/,
      `$1signingConfig signingConfigs.${MARKER}`,
    );
    if (nextWithRelease === nextWithBlock) {
      throw new Error('with-release-signing: could not find release debug signingConfig in build.gradle.');
    }

    cfg.modResults.contents = nextWithRelease;
    return cfg;
  });
};
