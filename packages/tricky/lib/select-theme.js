import { relative, resolve } from 'node:path';

import { minimist, glob } from 'zx';
import prompts from 'prompts';
import dotenv from 'dotenv';

import log from './log.js';
import loadTheme from '../src/load.js';


function loadEnv(path) {
  try {
    dotenv.config({
      path: resolve(path, '.env'),
    });
  }
  catch (e) {
    log.debug(e);
  }
}

export default async function selectTheme() {
  const argv = minimist(process.argv.slice(2), {
    string: ['path'],
    alias: {
      p: 'path',
    },
  });

  const result = await loadTheme(argv.path || process.cwd());

  if (result === undefined) {
    log.error('No configuration found');
    process.exit(1);
  }

  if (!Array.isArray(result)) {
    loadEnv(result.path);
    return result;
  }

  if (Array.isArray(result) && process.env.CI !== undefined) {
    log.error("Must pass --path flag when running in CI");
    process.exit(1);
  }

  log.debug(result);

  const { value } = await prompts({
    type: 'select',
    name: 'value',
    message: 'Select a store',
    choices: result.map(theme => ({
      title: theme.name,
      description: relative(process.cwd(), theme.path),
      value: theme,
    })),
  }, {
    onCancel() {
      log.error('Must make a selection in order to continue');
      process.exit(1);
    }
  })

  loadEnv(value.path);

  return value;
};
