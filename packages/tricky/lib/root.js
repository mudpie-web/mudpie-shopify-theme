import { $ } from 'zx';
import { join } from 'node:path';

const [ modulesDir ] = await $`npm root`.lines();
const root = join(modulesDir, '../');

export { root as default };
