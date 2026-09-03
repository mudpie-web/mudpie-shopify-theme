# Tricky Configuration Reference

Tricky uses [cosmiconfig](https://github.com/cosmiconfig/cosmiconfig) to load configuration. There are four configuration files, each with a distinct purpose.

---

## 1. Project Configuration — `package.json` (root)

Tells Tricky where to find store layer configs for the CLI selection menus.

```json
{
  "tricky": {
    "stores": ["stores/*"]
  }
}
```

---

## 2. Store Layer Config — `stores/<store>/tricky.config.js`

Defines how the store layer participates in builds and deployments.

```js
import { patterns } from '@rundtc/tricky';

export default {
  // Short id used in dist branch names: dist/<label>/<branch>
  label: "prod",

  // Display name shown in CLI selection menus
  name: "Snowdevil Production",

  // Glob patterns for files to include from this layer in the build
  // Use pre-defined patterns from src/patterns.js or custom globs
  patterns: patterns.config,

  // Backfill config: true = use same patterns as above, or provide explicit patterns
  backfill: true,

  // Store domains
  domains: {
    permanent: "snowdevil-prod.myshopify.com",   // myshopify.com domain (required)
    primary: "www.snowdevil.com",                 // Custom domain (optional — used in preview links)
  },

  // Lighthouse performance testing on preview themes (optional)
  performance: {
    paths: ['/', '/collections/all', '/products/snowboard', '/cart'],
  },

  // Storefront password bypass key (optional — needed if store is password-protected)
  storefront: {
    key: "747752d3aeb4db946ceade71104c838313fb4a4ba0fa718d86af4f9d5fc9cb66",
  },

  // Paths to parent layers (relative to this config file)
  extends: ["../../themes/base"],
};
```

### Pre-defined Pattern Sets (`src/patterns.js`)

| Pattern | Files matched |
|---|---|
| `patterns.config` | `config/settings_data.json`, `sections/*.json`, `templates/*.json` |
| `patterns.common` | All Shopify theme files (assets, layout, locales, snippets, etc.) |
| `patterns.l10n` | Localization files only |

---

## 3. Base Theme Layer Config — `themes/<theme>/tricky.config.js`

Configures the base theme layer — its build scripts and which files it contributes.

```js
import { patterns } from '@rundtc/tricky';

export default {
  label: 'base',
  name: 'Base Theme',

  // All standard theme files from this layer
  patterns: patterns.common,

  // Backfill only localization files from the dist branch
  backfill: patterns.l10n,

  // Scripts run during build and dev
  scripts: {
    build: 'npm run build',
    dev: 'npm run dev',
  },
};
```

The `scripts.build` command is run once during `tricky deploy` and `tricky preview`. The `scripts.dev` command is run (and watched) during `tricky dev`.

---

## 4. Dev Config — `stores/<store>/tricky.config.json`

Required for the `dev` command. Provides the Shopify store domain and which theme layers to merge during development.

```json
{
  "name": "Production Store",
  "env": {
    "SHOPIFY_FLAG_STORE": "store.myshopify.com"
  },
  "layers": [
    "themes/base"
  ]
}
```

Note: `layers` paths here are relative to the **project root**, not the store directory.

---

## Configuration Inheritance

When a store config specifies `extends`, Tricky loads each parent layer recursively. During a build, layers are processed in reverse tree order (deepest ancestor first), so upper layers override lower ones:

```
themes/base/  →  stores/prod/
  (laid down first)   (overrides base files)
```

This means any file in `stores/prod/` that shares a path with `themes/base/` will replace the base version in the compiled output.
