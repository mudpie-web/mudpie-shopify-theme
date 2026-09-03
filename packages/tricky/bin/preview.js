import { writeFile } from 'fs/promises';

import { $, minimist, tmpdir, glob } from 'zx';
import { stringify } from 'envfile';
import prompts from 'prompts';

import log from '../lib/log.js';
import selectTheme from '../lib/select-theme.js';
import { init as initClient, list, create, rename } from '../lib/api.js';


const delimiter = ': ';
const isCI = process.env.CI !== undefined;

const argv = minimist(process.argv.slice(2), {
  string: [
    'key',
    'name',
  ],
});

if (argv.key === undefined) {
  log.error('A `--key` argument is required');
  process.exit(1);
}

if (argv.name === undefined) {
  log.error('A `--name` argument is required');
  process.exit(1);
}

const localTheme = await selectTheme();

log.debug('Local Theme', localTheme);

const buildDir = await tmpdir();
log.info(`Created temp directory: ${buildDir}`);

try {
  await localTheme.build({ destination: buildDir });

  if (log.getLevel() <= log.levels.DEBUG) {
    const files = await glob("**/*", {
      cwd: buildDir,
    });
    log.debug(files);
  }

  initClient({
    shop: localTheme.domains.permanent,
    token: process.env.SHOPIFY_CLI_THEME_TOKEN,
  });

  const themes = await list();

  log.debug(`Remote Theme List:`, themes);

  const themePrefix = `${argv.key}${delimiter}`;
  const themeName = `${themePrefix}${argv.name}`;

  const matchingThemes = themes
    .filter(({ role, name }) =>
      role === 'development' &&
      new RegExp(`^${themePrefix}`).test(name)
    );

  log.debug('Matching Themes:', matchingThemes);

  let remoteTheme;

  if (matchingThemes.length === 1) {
    remoteTheme = matchingThemes[0];
  } else if (matchingThemes.length > 1) {
    log.warn('Multiple themes found. Using the first one, but cleanup is necesary.');
    remoteTheme = matchingThemes[0];
  } else if (matchingThemes.length === 0) {
    log.info('No existing theme found with the specified key. Creating a new theme.');
    remoteTheme = await create({ name: themeName });
  }

  log.debug('Remote Theme:', remoteTheme);

  if (remoteTheme.name !== themeName) {
    remoteTheme = await rename({ id: remoteTheme.id, name: themeName });
    log.info(`Renamed theme to: ${remoteTheme.name}`);
    log.debug(remoteTheme);
  }

  const cli = $({
    env: {
      ...process.env,
      SHOPIFY_FLAG_PATH: buildDir,
      SHOPIFY_FLAG_STORE: localTheme.domains.permanent,
      SHOPIFY_FLAG_THEME_ID: remoteTheme.id,
      DEBUG: (log.getLevel() <= log.levels.DEBUG),
    },
  })`shopify theme push --json`

  cli.pipe(process.stdout);

  const lines = await cli.lines()

   let { theme: { editor_url, preview_url, errors } } = JSON.parse(lines.pop());

  // If there are no errors, the `errors` property will be missing
  if (errors !== undefined && Object.keys(errors).length > 0) {
    throw new Error(`Theme push failed with ${Object.keys(errors).length} error(s): ${JSON.stringify(errors, null, 2)}`);
  } else {
    log.info('✅ Theme pushed successfully');
  }

  const previewURL = new URL(preview_url);

  if (localTheme.domains.primary !== undefined) {
    previewURL.hostname = localTheme.domains.primary;
  }

  previewURL.searchParams.set('_ab', 0);
  previewURL.searchParams.set('_fd', 0);
  previewURL.searchParams.set('_sc', 1);
  previewURL.searchParams.set('pb', 1);

  if (localTheme.storefront.key !== undefined) {
    previewURL.searchParams.set('key', localTheme.storefront.key);
  }

  preview_url = previewURL.toString();

  log.info(`Editor URL: ${editor_url}`);
  log.info(`Preview URL: ${preview_url}`);

  const performanceMeasurementEnabled = Array.isArray(localTheme.performance?.paths);
  log.debug('Performance measurement enabled:', performanceMeasurementEnabled)

  const perfEnv = {
    PERFORMANCE_MEASUREMENT_ENABLED: performanceMeasurementEnabled,
  }

  if (performanceMeasurementEnabled === true) {
    // Creating a base URL which will be used to configure the URLs for Lighthouse
    const baseURL = new URL(preview_url);
    // Hides the preview bar
    baseURL.searchParams.delete('pb');
    baseURL.searchParams.delete('key');
    baseURL.searchParams.delete('preview_theme_id');

    const urls = localTheme.performance.paths.map((path) => {
      const mergedURL = new URL(path, baseURL);

      for (const [key, value] of baseURL.searchParams) {
        mergedURL.searchParams.set(key, value);
      }

      return mergedURL.toString();
    });

    log.debug('Performance URLs:', urls);

    perfEnv.PERFORMANCE_URLS = JSON.stringify(urls);
  }

  if (isCI === true) {
    const env = stringify({
      PREVIEW_URL: preview_url,
      EDITOR_URL: editor_url,
      ...perfEnv,
    })

    console.debug('Writing to env file\n', env);

    await writeFile('.env.preview', env);
  }

}
catch (e) {
  log.error(e);
  process.exitCode = 1;
}

let shouldCleanUp = true;

if (isCI !== true) {
  const { value } = await prompts({
    type: 'confirm',
    name: 'value',
    message: 'Do you want to clean up the build directory?',
    initial: true,
  }, {
    onCancel() {
      return false;
    }
  });

  shouldCleanUp = value;
}

if (shouldCleanUp === true) {
  $`rm -rf ${buildDir}`;
  log.info(`Deleted temp directory\n: ${buildDir}`);
}
