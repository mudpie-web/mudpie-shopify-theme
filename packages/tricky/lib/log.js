import { minimist } from 'zx';
import log from 'loglevel';

const argv = minimist(process.argv.slice(2), {
  boolean: ['verbose'],
  alias: {
    v: 'verbose',
  },
});

let level = 'info';

if (argv.verbose) {
  level = 'trace';
} else if (process.env.CI !== undefined) {
  level = 'debug';
}

log.setLevel(level, false);

export default log;
