import { $, minimist, tmpdir } from 'zx';
import prompts from 'prompts';

import selectTheme from '../lib/select-theme.js';
import log from '../lib/log.js';

const argv = minimist(process.argv.slice(2), {
  string: ['from'],
  alias: {
    f: 'from',
  },
});

// Determine if we are running in a CI context
const isCI = process.env.CI !== undefined;

// Get the target theme
const localTheme = await selectTheme();
log.debug('Local Theme', localTheme);

async function gitStatusFileCount() {
  const gitStatus = await $`git status --porcelain`.lines();

  return gitStatus
    .filter((line) => line.length > 0)
    .length;
}

if (await gitStatusFileCount() > 0) {
  if (isCI === false) {
    const { value } = await prompts({
      type: 'confirm',
      name: 'value',
      message: 'There are uncommitted changes in the project directory. Do you want to continue?',
      initial: false,
    }, {
      onCancel() {
        return false;
      }
    });

    if (value === false) {
      process.exit();
    }
  } else {
    log.error('There are uncommitted changes in the project directory');
    process.exit(1);
  }
}

let sourceBranch = argv.from;

if (sourceBranch === undefined) {
  log.info('No source branch specified, using pattern defined from local theme');

  // Gather git info that we are going to need
  const [ currentBranch ] = await $`git branch --show-current`.lines();
  log.debug('Current Branch', currentBranch);

  sourceBranch = await localTheme.distBranchName(currentBranch);
  log.debug('Dist Branch Name', sourceBranch);

  if (sourceBranch === undefined) {
    log.error("Couldn't determine source branch name. Use --from to specify it.");
    process.exit(1);
  }
}

const cloneDir = await tmpdir();
log.info(`Created backfill clone directory: ${cloneDir}`);

let [ remoteURL ] = await $`git remote get-url origin`.lines();

const { GITHUB_ACTOR, GITHUB_TOKEN } = process.env;
if (GITHUB_ACTOR !== undefined && GITHUB_TOKEN !== undefined) {
  const url = new URL(remoteURL);

  url.username = GITHUB_ACTOR;
  url.password = GITHUB_TOKEN;

  remoteURL = url.toString();
}
log.debug('Remote URL', remoteURL);

// Clone the current repo
await $({ stdio: 'inherit' })`git clone ${remoteURL} ${cloneDir} --branch ${sourceBranch} --depth 1`;
log.debug('Cloned deployment repo');

const [ currentHash ] = await $`git -C ${cloneDir} rev-parse --short HEAD`.lines();
log.debug('Current Hash', currentHash);

log.debug('File List', await $`ls -laR ${cloneDir}`.text());

log.debug('Starting backfill…');
await localTheme.backfillFrom({ source: cloneDir });
log.info('Backfill complete');

const updatedFileCount = await gitStatusFileCount();
let shouldCommitAndPush = isCI === true && updatedFileCount > 0;

if (await updatedFileCount > 0) {
  log.info(`Files updated: ${updatedFileCount}`);

  if (isCI === false) {
    const { value } = await prompts({
      type: 'confirm',
      name: 'value',
      message: 'Do you want to add, commit, and push these changes?',
      initial: false,
    }, {
      onCancel() {
        return false;
      }
    });

    shouldCommitAndPush = value;
  }
} else {
  log.info('No changes to commit');
}

if (shouldCommitAndPush === true) {
  const commitMsg = `Backfill from \`${sourceBranch}\` (${currentHash})`;
  log.debug('Commit Message:', commitMsg);
  await $`git add .`;
  await $`git commit -m ${commitMsg}`;
  await $({ stdio: 'inherit' })`git push origin HEAD`;
  log.info('Changes committed and pushed');
}

let shouldCleanUp = isCI === false;

if (isCI === false) {
  const { value } = await prompts({
    type: 'confirm',
    name: 'value',
    message: 'Do you want to clean up the backfill clone?',
    initial: true,
  }, {
    onCancel() {
      return false;
    }
  });

  shouldCleanUp = value;
}

if (shouldCleanUp === true) {
  await $`rm -rf ${cloneDir}`;
  log.info('Cleaned up backfill clone');
}
