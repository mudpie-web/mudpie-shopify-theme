import { patterns } from '@rundtc/tricky';

export default {
  label: "mudpie-rundtc-dev",
  name: "Mudpie RunDTC Dev Store",
  patterns: patterns.config,
  backfill: true,
  domains: {
    "permanent": "mudpie-rundtc-dev.myshopify.com",
  },
  // performance: {
  //   paths: [
  //     '/',
  //     '/pages/typography',
  //   ]
  // },
  storefront: {
    key: "d4a0c94b466f07c0e96ee18070e04425358f92fc0da56a055f69e0a2c1feb130",
  },
  extends: [
    "../../themes/horizon"
  ]
};
