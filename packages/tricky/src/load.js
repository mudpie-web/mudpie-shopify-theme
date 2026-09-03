import { resolve } from 'node:path';

import { cosmiconfig } from 'cosmiconfig';
import { glob } from 'zx';

import log from '../lib/log.js';
import Theme from './theme.js';

const { search } = cosmiconfig('tricky', {
  searchPlaces: [
    'tricky.config.js',
    'tricky.config.json',
    'package.json',
  ],
  async transform(result) {
    if (result === null) {
      return null;
    }

    const { config, filepath, isEmpty } = result;

    if (isEmpty) {
      return null;
    }

    return {
      ...config,
      path: resolve(filepath, '..'),
    }
  }
});

const cache = new Map();

export default async function load(path) {
  if (cache.has(path)) {
    return cache.get(path);
  }

  const config = await search(path);

  if (config === null) {
    return;
  }

  const theme = new Theme(config);
  cache.set(theme.path, theme);

  if (Array.isArray(theme.stores) && theme.stores.length > 0) {
    const paths = await glob(config.stores, {
      cwd: config.path,
      onlyDirectories: true,
    });

    return (await Promise.all(paths.map(load)))
      .filter(theme => theme instanceof Theme);
  }

  if (Array.isArray(theme.extends) && theme.extends.length > 0) {
    theme.extends = (await Promise.all(
        theme.extends.map(path => load(resolve(theme.path, path))))
      ).filter(theme => theme instanceof Theme);
  }

  return theme;
}