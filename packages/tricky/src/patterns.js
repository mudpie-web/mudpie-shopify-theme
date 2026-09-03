export const config = [
  'config/settings_data.json',
  // https://help.shopify.com/en/manual/online-store/themes/customizing-themes-for-markets#change-inheritance
  'config/markets.json',
  'sections/*.json',
  'templates/*.json',
  'templates/customers/*.json',
  'templates/metaobject/*.json',
];

export const l10n = [
  'locales/*.json',
];

export const files = [
  'assets/*',
  'config/settings_schema.json',
  'layout/*.liquid',
  'blocks/*.liquid',
  'sections/*.liquid',
  'snippets/*.liquid',
  'templates/*.liquid',
  'templates/customers/*.liquid',
];

export const common = [
  ...l10n, ...files,
];

export const theme = [
  ...config, ...common,
];

export default { config, l10n, files, common, theme };