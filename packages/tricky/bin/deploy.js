import { writeFile } from 'node:fs/promises';
import { relative, join } from 'node:path';

import { $, tmpdir, fs } from 'zx';
import prompts from 'prompts';

import selectTheme from '../lib/select-theme.js';
import log from '../lib/log.js';

// Get the target theme
const localTheme = await selectTheme();
log.debug('Local Theme', localTheme);

// Build the theme
const buildDir = await tmpdir();
log.info(`Created Build directory: ${buildDir}`);

await localTheme.build({ destination: buildDir });
log.info(`Theme build complete`);

// Gather git info that we are going to need
const [ currentBranch ] = await $`git branch --show-current`.lines();
log.debug('Current Branch', currentBranch);

const distBranchName = await localTheme.distBranchName(currentBranch);
log.debug('Dist Branch Name', distBranchName);

const [ currentHash ] = await $`git rev-parse --short HEAD`.lines();

const deploymentDir = await tmpdir();
log.info(`Created deployment directory: ${deploymentDir}`);

let [ remoteURL ] = await $`git remote get-url origin`.lines();

const { GITHUB_ACTOR, GITHUB_TOKEN } = process.env;
if (GITHUB_ACTOR !== undefined && GITHUB_TOKEN !== undefined) {
  const url = new URL(remoteURL);

  url.username = GITHUB_ACTOR;
  url.password = GITHUB_TOKEN;

  remoteURL = url.toString();
}
log.debug('Remote URL', remoteURL);

if (localTheme.requiresBackfill() === true) {
  // Write a backfill source file, which will allow for automated backfills to easily refer to the correct source branch and theme
  const backfillConfig = {
    source: {
      branch: currentBranch,
      path: relative(process.cwd(), localTheme.path),
      label: localTheme.label,
    }
  };

  await writeFile(`${buildDir}/backfill.json`, JSON.stringify(backfillConfig, null, 2));
  log.debug(`Created backfill config file`);

  let backfillWorkflowSource = join(process.cwd(), '.github/workflows/backfill.yml');
  let backfillWorkflowDestination = join(buildDir, '.github/workflows/backfill.yml');

  if (fs.pathExists(backfillWorkflowSource)) {
    await $`mkdir -p ${join(backfillWorkflowDestination, '..')} && cp ${backfillWorkflowSource} ${backfillWorkflowDestination}`;
    log.debug(`Copied backfill workflow to build directory`);
  }
} else {
  log.debug(`No backfill config file required`);
}

// Clone the current repo
await $({ stdio: 'inherit' })`git clone ${remoteURL} ${deploymentDir} --depth 1 --no-single-branch --no-checkout`;
log.debug('Cloned deployment repo');



// Checkout deployment branch
try {
  await $`git -C ${deploymentDir} checkout ${distBranchName}`;
} catch (e) {
  await $`git -C ${deploymentDir} checkout --orphan ${distBranchName}`;
  await $`git -C ${deploymentDir} reset --hard`;
}
log.debug('Checked out deployment branch');

// Copy build to deployment directory
await $`cp -r ${buildDir}/. ${deploymentDir}`;

// Ouput the diff between both directories.
// TODO: parse this output, ignore .git and other files that are not relevant, and warn if there are files that are not being backfilled.
await $({ stdio: 'inherit' })`diff -qr ${buildDir} ${deploymentDir}`.nothrow();

// Commit files to deployment branch
await $`git -C ${deploymentDir} add .`;

const gitStatus = await $`git -C ${deploymentDir} status --porcelain`.lines();

const updatedFileCount = gitStatus
  .filter((line) => line.length > 0)
  .length;

if (updatedFileCount === 0) {
  log.warn('No files to commit');
} else {
  const commitMsg = `Deployment from \`${currentBranch}\` (${currentHash})`;
  await $`git -C ${deploymentDir} commit -m ${commitMsg}`;
  log.info('Commited files to deployment branch with message:', commitMsg);

  // Sets to true if the CI environment variable is set
  let shouldPush = process.env.CI !== undefined;

  // In a non-CI context, prompt the user to set the above value
  if (process.env.CI === undefined) {
    const { value } = await prompts({
      type: 'confirm',
      name: 'value',
      message: 'Do you want to push changes to the deployment branch to origin?',
      initial: false,
    }, {
      onCancel() {
        return false;
      }
    })

    shouldPush = value;
  }

  // If the user or context determines that we should push, then push the deployment branch
  if (shouldPush === true) {
    await $`git -C ${deploymentDir} push --set-upstream origin ${distBranchName}`;
    log.info(`Pushed deployment branch to origin`);
  }
}

// A variable that determines whether build/deployment directories should be cleaned up
// Defaults to true if we're in a CI environment
let shouldClean = process.env.CI !== undefined;

// If we're not in a CI context, prompt the user to set the above value
if (process.env.CI === undefined) {
  const { value } = await prompts({
    type: 'confirm',
    name: 'value',
    message: 'Do you want to clean up temp directories?',
    initial: true,
  }, {
    onCancel() {
      return false;
    }
  })

  shouldClean = value;
}

// If the user or context determines that we should clean up, then delete the build and deployment directories
// Otherwise, log the directories for debugging purposes
if (shouldClean === true) {
  await $`rm -rf ${deploymentDir} ${buildDir}`;
  log.info(`Deleted temporary directories`);
} else {
  log.info(`Build Directory: ${buildDir}`);
  log.info(`Deployment Directory: ${deploymentDir}`);
}
