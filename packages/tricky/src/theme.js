import concurrently from 'concurrently';
import { $, glob } from 'zx';

import patterns from './patterns.js';
import log from '../lib/log.js';

const stringReplaceRegex = /{{\s*([\w.]+)\s*}}/g

export default class Theme {
  label;
  name;
  path;
  domains = {
    'permanent': undefined,
    'primary': undefined,
  };
  patterns = [
    ...patterns.theme,
  ];
  backfill = false;
  branchNameTemplate = 'dist/{{ label }}/{{ sourceBranch }}';
  stores = [];
  extends = [];
  scripts = {
    build: undefined,
    dev: undefined,
  };


  constructor(config = {}) {
    Object.assign(this, config);
  }

  async distBranchName(sourceBranch) {
    if (sourceBranch === undefined) {
      throw new Error('A `sourceBranch` argument is required to return the distribution branch name');
    }

    const value = this
      .branchNameTemplate
      .replace(stringReplaceRegex, (match, keyPath) => {
        // Prevents recursion
        if (keyPath === 'branchNameTemplate') {
          return '';
        }
        // Split the key path and reduce over the data object to access the value
        return keyPath
          .split('.')
          .reduce(
            (acc, key) => acc[key],
            {
              ...this,
              sourceBranch,
            },
          );
      })
      .replace(/\/$/, '');

    try {
      await $`git check-ref-format --branch ${value}`.quiet();
    }
    catch(e) {
      log.error(`The branch name "${value}" is invalid`);
      throw e;
    }

    return value;
  }

  async build({ destination } = {}) {
    if (destination === undefined) {
      throw new Error('A `destination` parameter is required to build a theme');
    };

    if (Array.isArray(this.extends) && this.extends.length > 0) {
      for (let i = this.extends.length - 1; i >= 0; i--) {
        await this.extends[i].build({ destination });
      }
    }

    if (this.scripts.build !== undefined) {
      const buildScript = Array.isArray(this.scripts.build) ? this.scripts.build : [this.scripts.build];
      const { result } = concurrently(buildScript, {
        cwd: this.path,
        prefix: `[${this.label || this.name}]`,
      });

      await result;
    }

    // TODO: don't assume all files are in the root of the theme's path
    const files = await glob(this.patterns, {
      cwd: this.path,
    });

    await $`rsync ${[
      '-avm',
      '--info=FLIST0',
      '--include=*/',
      ...files.map((file) => `--include=${file}`),
      '--exclude=*',
      `${this.path}/`,
      `${destination}/`,
    ]}`
  }

  async backfillFrom({ source } = {}) {
    if (source === undefined) {
      throw new Error('A `source` parameter is required to backfill a theme');
    }

    if (Array.isArray(this.extends) && this.extends.length > 0) {
      for (let i = this.extends.length - 1; i >= 0; i--) {
        await this.extends[i].backfillFrom({ source });
      }
    }

    if (Array.isArray(this.backfill) || this.backfill === true) {
      log.info(`Backfilling theme "${this.name}" (${this.label})`);
    } else {
      log.info(`Backfilling is disabled for theme "${this.name}" (${this.label})`);
      return;
    }

    const patterns = Array.isArray(this.backfill) ? this.backfill : this.patterns;
    log.debug('Backfill Patterns', patterns);

    const files = await glob(patterns, {
      cwd: source,
    });
    log.debug('Eligible Files', files)

    await $`rsync ${[
      '-Iavm',
      '--info=FLIST0',
      '--include=*/',
      ...files.map((file) => `--include=${file}`),
      '--exclude=*',
      `${source}/`,
      `${this.path}/`,
    ]}`;
  }

  requiresBackfill() {
    if (Array.isArray(this.backfill) || this.backfill === true) {
      return true;
    }

    if (Array.isArray(this.extends) && this.extends.length > 0) {
      for (let i = this.extends.length - 1; i >= 0; i--) {
        if (this.extends[i].requiresBackfill() === true) {
          return true;
        }
      }
    }

    return false;
  }
}