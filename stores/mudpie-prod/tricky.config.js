import { patterns } from '@rundtc/tricky';

export default {
  label: "mudpie-prod",
  name: "Mudpie Theme",
  patterns: patterns.config,
  backfill: true,
  domains: {
    "permanent": "mudpie-prod.myshopify.com",
  },
  // performance: {
  //   paths: [
  //     '/',
  //     '/pages/typography',
  //   ]
  // },
  storefront: {
    key: "f6c52ed835c94fdf0ceeba11897cb257fdcea5363e0ffd6849a6e165c650ba40",
  },
  extends: [
    "../../themes/horizon"
  ]
};
