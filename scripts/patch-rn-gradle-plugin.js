const fs = require('node:fs');
const path = require('node:path');

const settingsPath = path.join(
  __dirname,
  '..',
  'node_modules',
  '@react-native',
  'gradle-plugin',
  'settings.gradle.kts',
);

if (!fs.existsSync(settingsPath)) {
  throw new Error('React Native Gradle plugin settings file was not found after npm install.');
}

const original = fs.readFileSync(settingsPath, 'utf8');
const legacy = 'org.gradle.toolchains.foojay-resolver-convention").version("0.5.0")';
const compatible = 'org.gradle.toolchains.foojay-resolver-convention").version("1.0.0")';

if (original.includes(compatible)) {
  process.stdout.write('React Native Gradle toolchain plugin is already Gradle 9 compatible.\n');
} else if (original.includes(legacy)) {
  fs.writeFileSync(settingsPath, original.replace(legacy, compatible));
  process.stdout.write('Updated Foojay resolver to 1.0.0 for Gradle 9 compatibility.\n');
} else {
  throw new Error('Unexpected Foojay resolver declaration; refusing to modify unknown Gradle plugin settings.');
}
