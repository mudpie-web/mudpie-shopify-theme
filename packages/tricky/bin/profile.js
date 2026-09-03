import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { $, retry, minimist } from 'zx';
import { tasks } from '@clack/prompts';

import selectTheme from '../lib/select-theme.js';
import log from '../lib/log.js';
import { log as clack, select, cancel, isCancel } from '@clack/prompts';

const argv = minimist(process.argv.slice(2), {
  boolean: ['verbose'],
  alias: {
    v: 'verbose',
  },
});

// Clone process.env without the theme token
const cleanEnv = { ...process.env };
delete cleanEnv.SHOPIFY_CLI_THEME_TOKEN;

// Get the target theme
const localTheme = await selectTheme();
log.debug('Local Theme', localTheme);

// Check for configured performance paths
if (!Array.isArray(localTheme.performance?.paths) || localTheme.performance.paths.length === 0) {
  log.info(
    'No performance paths are configured for this theme. ' +
    'Add a `performance.paths` array to `tricky.config.js` to enable profiling.',
  );
  process.exit(0);
}

const { paths: performancePaths } = localTheme.performance;
log.debug('Performance Paths', performancePaths);

let themeOptions = [];

// Get the development theme ID via shopify theme info
const { theme: devTheme } = await $({
  env: {
    ...cleanEnv,
    SHOPIFY_FLAG_STORE: localTheme.domains.permanent,
  },
})`shopify theme info --json --development`.json();

log.debug('Development Theme Info', devTheme);

if (devTheme.id != undefined) {
  themeOptions.push({
    value: devTheme.id,
    label: 'Development Theme',
    hint: devTheme.name,
  });
}

// Get the live theme ID via shopify theme list
const [liveTheme] = await $({
  quiet: !argv.verbose,
  env: {
    ...cleanEnv,
    SHOPIFY_FLAG_STORE: localTheme.domains.permanent,
  },
})`shopify theme list --json --role live`.json();

log.debug('Live Theme Info', liveTheme);

if (liveTheme.id != undefined) {
  themeOptions.push({
    value: liveTheme.id,
    label: 'Published Theme',
    hint: liveTheme.name,
  });
}

if (themeOptions.length === 0) {
  log.error('No development or live themes found for the store. Cannot proceed with profiling.');
  process.exit(1);
}

const themeId = await select({
  message: 'Select theme to profile',
  options: themeOptions,
});

if (isCancel(themeId)) {
  cancel('No theme selected. Aborting.');
  process.exit(0);
}

log.debug('Selected Theme ID', themeId);

// Converts a URL path into a safe, handleized filename segment
function handleize(urlPath) {
  if (urlPath === '/' || urlPath === '') {
    return 'index';
  }

  return urlPath
    .replace(/^\//, '')
    .replace(/[^a-z0-9]+/gi, '-')
    .toLowerCase();
}

// Create the timestamped output directory
const timestamp = new Date().toISOString().replace(/:/g, '-');
const outputDir = join(localTheme.path, 'performance', 'liquid', timestamp);
await mkdir(outputDir, { recursive: true });
log.debug('Profile output directory', outputDir);

// Ensure .gitignore exists and contains performance/*
const gitignorePath = join(localTheme.path, '.gitignore');
try {
  const gitignoreContent = await $`cat ${gitignorePath}`.text();
  if (!gitignoreContent.includes('performance/*')) {
    await $`echo 'performance/*' >> ${gitignorePath}`;
    log.debug('.gitignore updated with performance/* pattern');
  }
} catch (e) {
  // File doesn't exist, create it
  await writeFile(gitignorePath, 'performance/*\n');
  log.debug('.gitignore created with performance/* pattern');
}

const MAX_RETRIES = 3;

log.debug(`Starting profiling for ${performancePaths.length} paths with up to ${MAX_RETRIES} retries each`);
async function runProfileWithRetry(urlPath) {
  const outputPath = join(outputDir, `${handleize(urlPath)}.json`);

  log.debug(`${urlPath}: starting retry loop`);
  return retry(MAX_RETRIES, async () => {
    try {
      log.debug(`${urlPath}: starting profile run`);
      const result = await $({
        quiet: !argv.verbose,
        env: {
          ...cleanEnv,
          SHOPIFY_FLAG_STORE: localTheme.domains.permanent,
          SHOPIFY_FLAG_THEME_ID: themeId,
        },
      })`shopify theme profile --json --url ${urlPath}`.pipe(outputPath);

      log.debug(`${urlPath}: Output saved to ${outputPath}`);
      return outputPath;
    } catch (error) {
      log.debug(`${urlPath}: `, error.message);
      return error;
    }
  });
}

// Kick off all profile runs concurrently before tasks() begins, so they run in parallel
// const profilePromises = performancePaths.map((urlPath) => runProfileWithRetry(urlPath));

await tasks(
  performancePaths.map((urlPath, index) => ({
    title: `${urlPath}: Profiling`,
    task: async () => {
      log.debug(`${urlPath}: Profiling`);
      await runProfileWithRetry(urlPath);
      log.debug(`${urlPath}: Done`);
      return `${urlPath}: Done`;
    },
  })),
);

// Point user to where the profiles are saved
clack.success(`Profiles saved to: ${outputDir}`);

clack.success(`Next steps: open profiles with https://www.speedscope.app`)
