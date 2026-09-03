---
name: rundtc-tricky
description: 'Tricky CLI and monorepo workflow for RunDTC Shopify themes. Use whenever asked about starting the dev server, deploying themes, creating preview themes, backfilling merchant edits, how the layer system or distribution branches work, or what any tricky command does. Also use when any question touches the build pipeline, store configuration, the dist/* branches, or the backfill workflow — even if the user just asks "how does deployment work here?" or "why is my change not showing up?"'
argument-hint: 'Describe what you need to do (dev, deploy, backfill, configure, etc.)'
---

# Tricky CLI — RunDTC Shopify Theme Tooling

## What Tricky Is

RunDTC's Tricky (`@rundtc/tricky`) is a custom CLI that wraps Shopify CLI to orchestrate multi-store Shopify theme development. It lives in `packages/tricky/`. Developers interact with it almost exclusively through `npm run dev`.

## Critical Rules

- **Never edit `assets/build.*`** — these are compiled output. Edit source files in `src/`.
- **Never run `shopify theme dev` directly** — always use `npm run dev` (or `npx tricky dev`). The wrapper sets up the correct environment, merges layers, and starts watchers.
- **Changes in `themes/base/` affect all stores** — base is shared; store-specific overrides live in `stores/*/`.

## Monorepo Structure

```
packages/
└── tricky/                     # CLI tool source
stores/
└── <store>/                    # Store-specific layer (config, templates, section groups)
    ├── config/                 # settings_data.json
    ├── sections/               # Section group JSON (e.g. group_header.json)
    ├── templates/              # Liquid templates (gift_card.liquid only)
    ├── tricky.config.js        # Layer config (build patterns, inheritance)
    └── tricky.config.json      # Dev config (store domain, layer paths)
themes/
└── <theme-root>/               # Shared theme layer (Liquid, assets, locales)
```

## The Layer System

Themes are built by merging multiple **layers** into a single deployable theme. Layers inherit each other via `extends`:

```
stores/<store>/ (top layer — store config, templates)
    └── extends → themes/base/ (base layer — all shared code)
```

Tricky overlays layers in reverse tree order: base files are laid down first, then store-specific files override. The merged result is written to a temporary build directory, which Shopify CLI serves.

## Distribution Branches

Because Shopify's GitHub integration requires a flat theme directory (incompatible with the monorepo layout), Tricky manages **orphan distribution branches**:

```
dist/<store-label>/<source-branch>
# e.g.: dist/prod/main, dist/staging/env/staging
```

Each deploy compiles all layers, then commits the merged theme to the appropriate dist branch. Shopify picks up changes from there. You never push to dist branches manually.

## Backfill Mechanism

Merchant edits in the Theme Editor are committed by Shopify to the dist branch. Tricky's backfill workflow syncs those edits back to the source monorepo branch so they aren't overwritten on the next deploy.

Only files matching `backfill` patterns are synced (typically `config/settings_data.json`, `sections/*.json`, `templates/*.json`). This is fully automated via GitHub Actions — the `backfill.yml` workflow triggers on any `shopify[bot]` push to a dist branch.

## Commands

### Daily Development

```bash
npm run dev
# Prompts for store selection, asks about Theme Editor sync, then starts everything.
# Keyboard shortcuts while running: p (preview), e (editor), t (localhost)
```

```bash
npx tricky dev [--sync] [--verbose]
# --sync   Enable bidirectional Theme Editor sync
# --verbose  Enable verbose logging
```

### Deployment & Previews (usually run in CI)

| Command | Purpose |
|---|---|
| `npx tricky deploy [--path <store>] [--verbose]` | Build and push to distribution branch |
| `npx tricky preview --path <store> --key <key> --name <name>` | Create/update a dev theme for PR previews |
| `npx tricky backfill [--path <store>] [--from <branch>] [--verbose]` | Sync changes from dist branch back to source |
| `npx tricky list [--path <store>]` | List all themes on the store |

**Preview key convention:** Use `PR#<number>` as the key — this allows updates to reuse the same preview theme across pushes to the same PR.

### Environment Variables

| Variable | Used by |
|---|---|
| `SHOPIFY_CLI_THEME_TOKEN` | `preview`, `list` |
| `SHOPIFY_FLAG_STORE` | Set via store config for `dev` |
| `GITHUB_ACTOR` | `deploy`, `backfill` (CI) |
| `GITHUB_TOKEN` | `deploy`, `backfill` (CI) |
| `CI` | Auto-confirms prompts when set |

## Reference Files

Consult these for detailed schemas and CI integration:

| File | Read when you need... |
|---|---|
| [references/configuration.md](references/configuration.md) | Full config schemas for `tricky.config.js`, `tricky.config.json`, and project-level `package.json` |
| [references/ci-workflows.md](references/ci-workflows.md) | How `deploy.yml`, `pull-request.yml`, and `backfill.yml` GitHub Actions workflows work |
