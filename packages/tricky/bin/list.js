import selectTheme from '../lib/select-theme.js';
import { init as initClient, list } from '../lib/api.js';
import log from '../lib/log.js';

const theme = await selectTheme();

log.debug(theme);

initClient({
  shop: theme.domains.permanent,
  token: process.env.SHOPIFY_CLI_THEME_TOKEN,
});

const themes = await list();

log.info(themes);
