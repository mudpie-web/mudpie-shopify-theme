#!/usr/bin/env zx

import { join } from 'node:path';
import fs from 'node:fs/promises';
import http from 'node:http';

import { $, chalk, glob, sleep, tmpdir } from 'zx';
import { intro, outro, isCancel, cancel, select, confirm } from '@clack/prompts';
// import micromatch from 'micromatch';
import pDebounce from 'p-debounce';
import { watch } from 'chokidar';

import projectDir from '../lib/root.js';
import debug from '../lib/debug.js';

// Set a const named sync based on the presence of the `--sync` command-line argument
let sync = process.argv.includes('--sync') || undefined;
const verbose = process.argv.includes('--verbose');

// Based on the root directory, get the absolute path to the directory where we store all store-specific configs
const storesDir = join(projectDir, 'stores');

// Displays hello message. Formats subsequent prompts to look as if they are grouped.
intro(`RunDTC Shopify Dev Runner`);

// Use the location of the store.json file to determine valid environments
const configs = await glob('*/tricky.config.json', {
  cwd: storesDir,
  deep: 2,
})

// If no environments are found, display an error message and exit the process.
if (configs.length === 0) {
  outro(`No environments found.`);
  process.exit(1);
}

const environments = (await Promise.all(
  configs.map(async (config) => {
    const configPath = join(storesDir, config);

    try {
      const contents = await fs.readFile(configPath, 'utf-8')

      const data = JSON.parse(contents);

      data.path = join(configPath, '../');
      data.dirName = config.split('/')[0];

      return data;
    }
    catch(e) {
      return {};
    }
  })
)).filter((env) =>
  env.name !== undefined &&
  env.env.SHOPIFY_FLAG_STORE !== undefined
);

// If no valid environments are found, display an error message and exit the process.
if (environments.length === 0) {
  outro(`No valid environments found.`);
  process.exit(1);
}
debug(verbose, `Environments`, environments);

// Prompts the user to select an environment.
const selectedEnv = await select({
  message: 'Select Environment',
  options: environments.map((config) => ({
    value: config,
    label: config.dirName,
    hint: `${config.name}: ${config.env.SHOPIFY_FLAG_STORE}`,
  })),
});

debug(verbose, selectedEnv);

if (isCancel(selectedEnv)) {
  cancel('Operation cancelled.');
  process.exit(0);
}


if (sync === undefined) {
  // Prompts the user to confirm whether they want to sync changes to the selected environment.
  sync = await confirm({
    message: 'Synchronize config changes from Shopify Theme Editor?',
    initialValue: false,
  });

  debug(verbose, sync);

  if (isCancel(sync)) {
    cancel('Operation cancelled.');
    process.exit(0);
  }
}

outro(`Environment Setup Complete`);

const layerDir = join(projectDir, selectedEnv.layers[0]);
const layerPackageJson = join(layerDir, 'package.json');
let layerPackage = {};

try {
  layerPackage = JSON.parse(await fs.readFile(layerPackageJson, 'utf-8'));
  debug(verbose, `layerPackage`, layerDir, layerPackage);
} catch(e) {
  debug(verbose, `No package.json found in ${layerDir}`);
}

if (layerPackage?.scripts?.build !== undefined) {
  await $({
    cwd: layerDir,
  })`npm run build`.nothrow();
}

const buildDir = await tmpdir();
debug(verbose, `buildDir`, buildDir);

const configPatterns = [
  'config/settings_data.json',
  'sections/*.json',
  'templates/*.json',
  'templates/customers/*.json',
  'templates/metaobject/*.json',
]

const themePatterns = [
  'assets/*',
  'config/settings_schema.json',
  'layout/*.liquid',
  'locales/*.json',
  'blocks/*.liquid',
  'sections/*.liquid',
  'snippets/*.liquid',
  'templates/*.liquid',
  'templates/customers/*.liquid',
]

const rsync = async (patterns, source, destination) => {
  debug(verbose, `Running rsync from ${source} to ${destination}`);
  return $`rsync ${[
    '-avm',
    '--inplace',
    '--info=FLIST0',
    '--include=*/',
    ...patterns.map((pattern) => `--include=${pattern}`),
    '--exclude=*',
    source,
    destination,
  ]}`
}

const createWatcher = (patterns, source, destination) => {
  source = join(source, '/');
  destination = join(destination, '/');

  const debouncedRsync = pDebounce(rsync, 175);

  const watcher = watch(
    patterns,
    {
      cwd: source,
      usePolling: true,
    }
  ).on('all', async (event, path) => {
    debug(verbose, `Detected ${event} in ${path}`);
    await debouncedRsync(patterns, source, destination);
  });

  watcher.patterns = patterns;

  return watcher;
}

const watchers = [
  createWatcher(configPatterns, selectedEnv.path, buildDir),
  createWatcher(themePatterns, layerDir, buildDir),
]

if (sync === true) {
  await sleep(2000);

  watchers.push(
    createWatcher(configPatterns, buildDir, selectedEnv.path),
  )
}


console.log(`Starting ${chalk.bold(`shopify theme dev`)}`);

// Since we want to run the CLI continuously as a watcher, and then perform cleanup after the user chooses to exit the process,
// wee need to set up an AbortController, so that we can abort the process when the user sends a SIGINT.
const cliAbort = new AbortController();
const devAbort = new AbortController();
let devRunner;

if (layerPackage?.scripts?.dev !== undefined) {
  devRunner = $({
    ac: devAbort,
    stdio: 'inherit',
    cwd: layerDir,
  })`npm run dev`.nothrow();
}

const cli = $({
  ac: cliAbort,
  stdio: 'inherit',
  env: {
    ...process.env,
    ...selectedEnv.env,
    SHOPIFY_FLAG_PATH: buildDir,
    SHOPIFY_FLAG_POLL: true,
    // SHOPIFY_FLAG_NOTIFY: `http://localhost:${port}`,
    SHOPIFY_FLAG_THEME_EDITOR_SYNC: sync,
    // DEBUG: 1,
    // SHOPIFY_CLI_TTY: true,
  },
})`shopify theme dev`.nothrow();

// This allows users to send the SIGINT signal (Ctrl+C) to the parent process, and have it forwarded to the child process,
// in a way that allows the parent process to remain running until all subsequent cleanup processes have been completed.
process.on('SIGINT', () => {
  cliAbort.abort('Received SIGINT from parent process');
  devAbort.abort('Received SIGINT from parent process');
  // cli.kill();
});

// This will pause execution here, until Shopify CLI has been terminated.
// TODO: Figure out why `cli` still throws, even though we're using `.nothrow()`.
try {
  await Promise.all([
    cli,
    devRunner,
  ]);
}
catch(e) {}

// Makes sure the underlying Ruby process that SHopify CLI runs is terminated.
try {
  await $`pkill -9 -f 'shopify theme serve'`;
  debug(verbose, `Shopify CLI detached processes terminated`);
}
catch(e) {}

for (const watcher of watchers) {
  debug(verbose, `Watcher`, watcher, watcher.getWatched());
}

await Promise.all(watchers.map((watcher) => watcher.close()));
debug(verbose, `Watchers closed`);

await $`rm -rf ${buildDir}`;
console.log(`Deleted ${buildDir}`);

process.exit(0);


// The following is the cleanup process that will run after the user has exited the Shopify CLI.
await $`fusermount -u ${mergedDir}`;

await $`rm -rf ${tmpDir}`;
console.log(`overlay unmounted, directories cleared.`);


// console.log(tmpDir, upperDir, workDir, mergedDir);

process.exit(0);





// Copy the contents of the environment into the theme directory.
const rsyncFromEnvToSrc = await $`rsync ${[
  '-I',
  ...rsyncFlags,
  selectedEnv,
  'theme/',
]}`

// This is a function that will be used to sync the theme directory to the selected environment.
// It will be invoked indirectly via Shopify CLI, any time it detects changes in the theme directory,
// and once again once `shopify theme dev` has completed running.
const rsyncFromSrcToEnv = () => {
  return $`rsync ${[
    ...rsyncFlags,
    'theme/',
    selectedEnv,
  ]}`
}

// This concludes the part of this script that groups the prompts required of the user.
outro(`Environment setup complete`);

// We're about to run `shopify theme dev`, so the following is the setup required for it.

// Create a server that listens for incoming webhook requests. This server will be passed
// to the Shopify CLI, which will post to it whenever files are updated. We'll use this to
// trigger a `rsync` from the theme directory to the selected environment.
const server = http.createServer((req, res) => {
  let body = '';

  req.on('data', (chunk) => {
    body += chunk;
  });

  req.on('end', () => {
    const { files } = JSON.parse(body);

    if (micromatch.some(files, ['config/settings_data.json', 'sections/*.json', 'templates/**/*.json'])) {
      rsyncFromSrcToEnv().then((output) => {
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

        console.log(`${chalk.gray(`  • ${time} `)}Backfilled`);
      });
    }

    res.end();
  });
});

function findRandomPort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, () => {
      const port = server.address().port;
      server.close(() => {
        resolve(port);
      });
    });
  });
}

const port = await findRandomPort();

server.listen(port, () => {
  console.log(`Webhook server is running on port ${port}`);
});

console.log(`Starting ${chalk.bold(`shopify theme dev`)}`)

// Since we want to run the CLI continuously as a watcher, and then perform cleanup after the user chooses to exit the process,
// wee need to set up an AbortController, so that we can abort the process when the user sends a SIGINT.
// const ac = new AbortController();

// const cli = $({
//   ac,
//   stdio: 'inherit',
//   env: {
//     ...process.env,
//     ...env,
//     SHOPIFY_FLAG_PATH: 'theme/',
//     SHOPIFY_FLAG_POLL: true,
//     SHOPIFY_FLAG_NOTIFY: `http://localhost:${port}`,
//     SHOPIFY_FLAG_THEME_EDITOR_SYNC: sync,
//   },
// })`shopify theme dev`.nothrow();

// // This allows users to send the SIGINT signal (Ctrl+C) to the parent process, and have it forwarded to the child process,
// // in a way that allows the parent process to remain running until all subsequent cleanup processes have been completed.
// process.on('SIGINT', () => {
//   ac.abort('Received SIGINT from parent process');
// });

// // This will pause execution here, until Shopify CLI has been terminated.
// // TODO: Figure out why `cli` still throws, even though we're using `.nothrow()`.
// try {
//   await cli;
// }
// catch(e) {}

// // The following is the cleanup process that will run after the user has exited the Shopify CLI.


// Closes the webhook server that was listening for events.
console.log(`Shutting down webhook server`);
server.close();

// Syncs local changes in the theme directory to the selected environment.
console.log(`Syncing changes to ${selectedEnv}`);
await rsyncFromSrcToEnv();

const filesToDelete = (await $`rsync ${[
  '-I',
  ...rsyncFlags,
  selectedEnv,
  'theme/',
]}`)
  .lines()
  .filter((line) => line.endsWith('.json'));

console.log(`Deleting temp files from theme directory`);
await $({
  stdio: 'inherit',
  cwd: 'theme/',
})`rm ${filesToDelete}`;

console.log('Done');
