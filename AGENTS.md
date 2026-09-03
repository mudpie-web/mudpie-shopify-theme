# AI Coding Instructions

## Architecture Overview

This is a **monorepo** containing a Shopify theme with custom build orchestration. Key architectural decisions:

- **`tricky` CLI**: Custom build tool in `packages/tricky/` orchestrates development, deployment, and theme operations
- **Multi-store deployment**: Single codebase deploys to multiple environments via `stores/` configs
- **Git-based deployments**: CI/CD creates distribution branches (e.g., `dist/base/main`) for Shopify GitHub integration

### Directory Structure
```
packages/           # Local packages
└── tricky/         # Custom CLI for theme operations
stores/             # Directories for each store environment (e.g., prod, staging)
└── */              # Store-specific layer directory (usually the myshopify domain)
    ├── config/     # settings_data.json (not settings_schema.json)
    ├── sections/   # Section groups (group_header.json)
    └── templates/  # Liquid templates only (gift_card.liquid)
themes/             # Directories for each theme layer
└── base/           # Theme-specific layer directory (e.g., <theme-root>)
```

## Essential Development Commands

- **`npm run dev`**: Starts `tricky dev` server (runs Shopify CLI + build watchers)
  - Prompts for environment selection and sync preferences
    - If Sync is enabled, changes made in the Shopify Theme Editor will be pulled into the local codebase
  - Use keyboard shortcuts: `p` (preview), `e` (editor), `t` (localhost)

## Critical Development Rules

1. **Always use `npm run dev`**: Don't run Shopify CLI directly; use tricky wrapper
2. **Respect the monorepo**: Changes in `themes/base/` affect all stores

## Project Skills

- `rundtc-tricky`: How to use the Tricky CLI and understand the layer system

## Nested AGENTS.md docs:

- [themes/base/AGENTS.md](./themes/base/AGENTS.md)
