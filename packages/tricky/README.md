# @rundtc/tricky

**RunDTC Shopify Tooling** — A set of tools and best practices that enable an opinionated workflow for Git-based Shopify theme development and deployment.

---

## Table of Contents

- [Purpose](#purpose)
- [Benefits](#benefits)
- [Architecture](#architecture)
  - [Overview](#overview)
  - [Concepts](#concepts)
  - [Considerations & Trade-offs](#considerations--trade-offs)
  - [Directory Structure](#directory-structure)
- [Usage](#usage)
  - [Environment](#environment)
  - [Installation](#installation)
  - [`dev` Command](#dev-command)
- [Workflow Commands](#workflow-commands)
  - [`preview` — Generate Preview Themes](#preview--generate-preview-themes)
  - [`deploy` — Deploy to Distribution Branches](#deploy--deploy-to-distribution-branches)
  - [`backfill` — Sync Changes from Distribution](#backfill--sync-changes-from-distribution)
  - [`list` — List Remote Themes](#list--list-remote-themes)
  - [Environment Variables](#environment-variables)
- [Configuration](#configuration)
  - [Project Configuration](#project-configuration)
  - [Store Layer Configuration](#store-layer-configuration)
  - [Base Theme Layer Configuration](#base-theme-layer-configuration)
  - [Dev Configuration](#dev-configuration)
  - [Configuration Inheritance](#configuration-inheritance)
- [GitHub Workflows Integration](#github-workflows-integration)
  - [Deploy Workflow](#deploy-workflow)
  - [Pull Request Preview Workflow](#pull-request-preview-workflow)
  - [Backfill Workflow](#backfill-workflow)
- [Development](#development)
  - [Shell Scripting with zx](#shell-scripting-with-zx)
  - [Other Dependencies](#other-dependencies)
  - [Internal Modules](#internal-modules)
  - [Verbose Logging](#verbose-logging)
  - [Local Testing](#local-testing)
  - [Temporary Directories for Builds](#temporary-directories-for-builds)

---

## Purpose

Shopify provides first-party CLI tools, which enable developers to carry out basic theme operations. However, those tools stop short of providing a comprehensive workflow for large development teams working collaboratively on multiple themes across multiple stores.

Tricky fills that gap by wrapping Shopify's CLI and Github integration with a set of tools and best practices that enable an opinionated workflow for theme development, deployment, and maintenance.

## Benefits

- **Streamlined [DX](https://en.wikipedia.org/wiki/User_experience#Developer_experience)**: Developers only have to run `npm run dev` for day-to-day development.
- **Modern Build-time Tooling**: Support for custom build scripts and asset compilation as part of the theme build process to leverage modern frontend tooling. (i.e. Tailwind, Javascript bundlers, linters, etc.) while at the same time being completely agnostic to the actual tools/frameworks used.
- **Multi-store, Multi-theme Support**: Seamlessly manage multiple themes and stores within a single repository. Easily enable staging and production Shopify environments.
- **Git-based Development Workflow**: A Netlify-style workflow that leverages branches and pull requests for previews and deployment.
- **Automated Deployments**: Leverage GitHub Actions to automate theme deployments. Frees up time to focus on new feature development, and eliminates the stress and error-prone nature of manually pushing/pulling themes.
- **Automated Previews**: Automatically generate preview themes for pull requests. Enables stakeholders to review changes in a live environment before merging.
- **Per-PR Performance Testing**: Automatically run Lighthouse performance tests against preview themes for each pull request to prevent performance regressions.

## Architecture

### Overview

Tricky consists of three main components:
- A CLI tool that wraps Shopify CLI to orchestrate and streamline theme development operations.
- A monorepo structure that separates common theme source code from store-specific configuration.
- GitHub Actions workflows that consume Tricky CLI commands to automate deployments, previews, and backfilling.

### Concepts

- **Layers**:
  - Themes are composed of multiple layers, each representing a slice of theme files and configuration.
  - Layers can inherit other layers.
  - Typically this manifests as store-specific layers (i.e. template and settings JSON files), which inherit a base theme layer with assets and code (Liquid, locales, compiled javascript, fonts, etc.) which Tricky CLI overlays and compiles into a singular deployable theme.
  - Defined in the `tricky.config.json` file.
- **Distribution Branches**:
  - Because Shopify's GitHub integration requires a specific directory structure to deploy themes from GitHub, it is incompatible with a monorepo directory structure to separate out individual layers.
  - Tricky solves this by automating the creation and management of "distribution branches". These [orphan branches](https://git-scm.com/docs/git-checkout/2.52.0#Documentation/git-checkout.txt---orphannew-branch) follow a naming convention (e.g., `dist/{store}/{branch}`) and contain the compiled theme files in the directory structure compatible with Shopify's Github integration, ready to connect to a Shopify Admin's Theme panel.
- **Backfills**:
  - Because changes made by merchants in the Shopify Theme Editor are persisted to distribution branches via Shopify's GitHub integration, and because those are orphan branches that do not share a history with the monorepo, this would otherwise lead to a situation where subsequent deployments from builds would overwrite merchants' edits.
  - Tricky solves this by providing a backfilling mechanism to automatically sync those changes from distribution branches back to the source theme branches. This ensures that merchant changes are not lost and remain in sync with the codebase.

### Considerations & Trade-offs

- **Opinionated Workflow**: Tricky enforces a specific workflow and structure for theme development. While this may not suit every team's needs, it provides a consistent and streamlined approach that reduces complexity and errors.
- **Learning Curve**: Teams will need to familiarize themselves with Tricky's commands and configuration
- **Dependency on GitHub Actions**: The automated workflows are tightly coupled with GitHub Actions. This is because Shopify does not provide a repository syncing mechanism for any platform other than Github. Teams using other CI/CD platforms may need to adapt the workflows accordingly. In addition, it requires teams to monitor GitHub Actions for downtime or issues.
- **Maintenance Overhead**: As a custom tool, Tricky may require ongoing maintenance to keep up with changes in Shopify's CLI, API, and best practices.
- **Discourages Direct Theme Edits**: By promoting a Git-based workflow, Tricky discourages direct edits in the Shopify Code Editor, which may be a shift for some teams accustomed to that approach. Since the source of truth is the code repository, direct edits to files which are not configured to be backfilled will be overwritten on the next deployment.
- **Complexity for Simple Themes**: For small teams or simple themes, the added complexity of Tricky's multi-layered approach may be unnecessary. In such cases, using Shopify's native CLI tools directly might be more straightforward.

### Directory Structure

```
packages/tricky/
├── index.js              # Main export
├── package.json          # Package manifest
├── README.md             # Documentation (this file)
├── bin/
│   ├── index.js          # CLI entry point & command router
│   ├── dev.js            # Local development orchestration
│   ├── preview.js        # PR preview theme generation
│   ├── deploy.js         # Distribution branch deployment
│   ├── backfill.js       # Migrates changes from distribution branch
│   └── list.js           # List remote themes
├── lib/
│   ├── api.js            # Shopify Admin API client
│   ├── log.js            # Logging utility
│   ├── root.js           # Project root resolver
│   ├── debug.js          # Debug helper
│   └── select-theme.js   # Theme selection prompt
└── src/
    ├── theme.js          # Theme class with build/backfill methods
    ├── patterns.js       # File glob patterns for theme operations
    └── load.js           # Configuration loader (cosmiconfig)
```


---

## Usage

### Environment

To ensure consistency between local development and CI/CD pipelines, this project includes a [Dev Container](https://containers.dev/) configuration (`.devcontainer.json`). Dev Containers provide an isolated, reproducible environment that closely mirrors the GitHub Actions runners.

**Benefits:**

- **Parity with CI**: The container uses the same operating system (Ubuntu) and Node.js versions and dependencies as GitHub Actions, reducing "works on my machine" issues.
- **Pre-configured tooling**: Shopify CLI, required system dependencies, and VS Code extensions are automatically installed.
- **Isolated `node_modules`**: A Docker volume mount keeps `node_modules` isolated from the host filesystem, improving performance.

**Usage:**

1. Install [Docker](https://www.docker.com/get-started) and the [Dev Containers extension](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers) for VS Code.
2. Open the project in VS Code.
3. When prompted, click **"Reopen in Container"** (or use the command palette: `Dev Containers: Reopen in Container`).
4. The container will build and install all dependencies automatically.

Once inside the container, you can run `npm run dev` and other Tricky commands with confidence that the environment matches what runs in GitHub Actions.

### Installation

Tricky is a workspace package within the monorepo. Ensure the tricky package is configured as a workspace in the root `package.json`:

```json
{
  "workspaces": [
    "packages/tricky",
    "themes/*",
    "stores/*"
  ]
}
```

Then install dependencies via npm:

```bash
npm install
```


### `dev` Command

Starts a local development environment. When properly confiured, this is the only command developers need on a daily basis.

```bash
npx tricky dev [--sync] [--verbose]
```

**Options:**

| Flag | Description |
|------|-------------|
| `--sync` | Enable Theme Editor sync (bidirectional) |
| `--verbose` | Enable verbose logging |

**What it does:**

Orchestrates the following steps:
1. Prompts you to select an environment from `stores/*/tricky.config.json`
2. Asks whether to sync changes from Shopify Theme Editor
3. Creates a temporary build directory
4. Runs build & dev/watcher scripts from each layer (if defined)
5. Copies and merges theme files from all layers to temporary build directory
6. Sets up file watchers for config and theme patterns
7. Starts `shopify theme dev` with the merged theme files
8. Optionally syncs Theme Editor changes back to the store config

---

## Workflow Commands

The following commands are typically run in CI via GitHub Actions, but can also be run locally for testing.

### `preview` — Generate Preview Themes

Creates or updates a development theme on Shopify for PR previews.

```bash
npx tricky preview --path <store-path> --key <unique-key> --name <theme-name>
```

**Required Options:**

| Flag | Description |
|------|-------------|
| `--path`, `-p` | Path to the store configuration |
| `--key` | Unique identifier for the theme (e.g., `PR#123`). This is used to update an existing preview theme if it exists. |
| `--name` | Human readable name for the theme |

**What it does:**

1. Loads the theme configuration from the specified path
2. Builds the theme to a temporary directory
3. Creates or finds an existing a development theme matching the key prefix
4. Pushes the built theme to Shopify via CLI
5. Outputs preview and editor URLs
6. In CI, writes URLs to `.env.preview` for downstream workflow steps

**Output Variables (CI):**

- `PREVIEW_URL` — Theme preview URL
- `EDITOR_URL` — Theme editor URL
- `PERFORMANCE_URLS` — JSON array of URLs for Lighthouse testing (if configured)

---

### `deploy` — Deploy to Distribution Branches

Builds and pushes theme files to a distribution branch for Shopify GitHub integration.

```bash
npx tricky deploy [--path <store-path>] [--verbose]
```

**What it does:**

1. Loads and builds the theme
2. Generates git info (current branch, commit hash)
3. Creates a `backfill.json` manifest (if backfill is enabled)
4. Clones the repo to a temporary directory
5. Checks out or creates the distribution branch (e.g., `dist/base/main`)
6. Copies built files and commits
7. Pushes to origin (automatically in CI, prompted locally)

**Distribution Branch Naming:**

The branch name is generated from the `branchNameTemplate` in the theme config:

```
dist/{{ label }}/{{ sourceBranch }}
# Example: dist/staging/main, dist/prod/env/staging
```

---

### `backfill` — Sync Changes from Distribution

Syncs changes from a distribution branch back to the source theme files.

```bash
npx tricky backfill [--path <store-path>] [--from <branch>] [--verbose]
```

**Options:**

| Flag | Description |
|------|-------------|
| `--path`, `-p` | Path to the store configuration |
| `--from`, `-f` | Source branch to backfill from (defaults to matching dist branch) |
| `--verbose`, `-v` | Enable verbose logging |

**What it does:**

1. Determines the source distribution branch
2. Clones the branch to a temporary directory
3. Runs `backfillFrom()` on the theme (respects backfill patterns)
4. Commits and pushes changes (in CI) or prompts (locally)

**Backfill Patterns:**

Only files matching the `backfill` patterns are synced. This typically includes:
- `config/settings_data.json` — Theme settings
- `sections/*.json` — Section configurations
- `templates/*.json` — Template JSON configurations


### `list` — List Remote Themes

Lists all themes on the Shopify store.

```bash
npx tricky list [--path <store-path>]
```

### Environment Variables

| Variable | Description | Used By |
|----------|-------------|---------|
| `SHOPIFY_CLI_THEME_TOKEN` | Theme Kit Access token | `preview`, `list` |
| `SHOPIFY_FLAG_STORE` | Shopify store domain | `dev` (via store config) |
| `GITHUB_ACTOR` | GitHub username | `deploy`, `backfill` |
| `GITHUB_TOKEN` | GitHub token for push | `deploy`, `backfill` |
| `CI` | Set in CI environments | Auto-confirms prompts |

---

## Configuration

Tricky loads configuration from:

- Project Configuration: `/package.json`
- Layer Configuration:
  - Store: `/stores/*/tricky.config.js`
  - Theme: `/themes/*/tricky.config.js`
- Dev Configuration: `/stores/*/tricky.config.json`
- Build Configuration: `/themes/*/package.json`

### Project Configuration

This specifies where to find layer configuration for developers to select from when running `dev` and other commands locally. Located in the project root `package.json`:

```json
{
  "name": "my-shopify-theme",
  "version": "1.0.0",
  ...
  "tricky": {
    "stores": [
      "stores/*"
    ]
  }
}
```

### Store Layer Configuration

Located in the store layer directory (e.g., `stores/*/tricky.config.js`):

```javascript
// Imports common file glob patterns for use in the configuration below
import { patterns } from '@rundtc/tricky';

export default {
  // Short identifier for the layer, used in distribution branch naming
  // e.g.: `dist/{label}/{sourceBranch}`
  // Example values: "prod", "staging", "dev"
  label: "prod",

  // Human-readable identifier for layers, making it easier to distinguish in CLI menus
  name: "Snowdevil Production",

  // Glob patterns for files to include in build from this layer
  // Array of glob patterns, or use pre-defined patterns from `src/patterns.js`
  patterns: patterns.config,

  // If true, backfill the same patterns as `patterns` property
  backfill: true,

  // Domains for the Shopify store
  domains: {
    // myshopify.com domain
    "permanent": "snowdevil-prod.myshopify.com",

    // Optional. If the store has a custom domain, preview links will use this domain instead of the permanent one. Recommended if third party apps are used which sometimes use referral domain authentication.
    "primary": "www.snowdevil.com"
  },

  // Enables Lighthouse performance testing on preview themes
  performance: {
    // Array of pathnames to test, relative to the store root
    // Can also include query parameters if necessary
    paths: [
      '/',
      '/collections/all',
      '/products/snowboard',
      '/pages/about-us',
      '/cart',
    ]
  },

  // If the storefront is password-protected, this key allows preview theme links to bypass the password page.
  storefront: {
    // This key can be obtained by:
    // 1. Navigating to the Shopify Admin > Online Store > Themes
    // 2. Click on the ellipsis (•••) next to the published theme
    // 3. Hover over "Preview"
    // 4. Right-click and "Copy link address"
    // 5. Extract the "key" query parameter value from the URL
    key: "747752d3aeb4db946ceade71104c838313fb4a4ba0fa718d86af4f9d5fc9cb66",
  },

  // Paths to other theme layers
  extends: [
    "../../themes/base"
  ]
};
```

### Base Theme Layer Configuration

Located in the theme layer directory (e.g., `themes/*/tricky.config.js`):

```javascript
// Imports common file glob patterns for use in the configuration below
import { patterns } from '@rundtc/tricky';

export default {
  // Short identifier
  label: 'base',

  // Human-readable identifier
  name: 'Base Theme',

  // Glob patterns to include in build from this layer
  // Array of glob patterns, or use pre-defined patterns from `src/patterns.js`
  patterns: patterns.common,

  // Glob patterns to select which files to backfill from distribution branches
  backfill: patterns.l10n,

  // Scripts to run during build and dev processes
  scripts: {
    build: 'npm run build',
    dev: 'npm run dev',
  },
};

```

### Dev Configuration

This is a requirement for the `dev` command, and is located in the store layer directory (e.g., `stores/*/tricky.config.json`):

```json
{
  // Human-readable identifier the layer
  "name": "Production Store",
  "env": {
    // myshopify.com domain
    "SHOPIFY_FLAG_STORE": "store.myshopify.com"
  },
  // Path to other theme layer
  "layers": [
    "themes/base"
  ]
}
```

### Configuration Inheritance

Layers can inherit other layers using the `extends` property:

```javascript
{
  extends: ['../../themes/base'],
  // Store-specific overrides...
}
```

When building, tricky processes layers in reverse tree order, allowing upper layers to override files from child layers.

---

## GitHub Workflows Integration

Tricky is designed to work seamlessly with GitHub Actions for automated theme previews, deployments, and backfills.

### Deploy Workflow

**File:** `.github/workflows/deploy.yml`

**Triggers:** Push to `main` or `env/**` branches

**Process:**

```
1. Collect all stores from `stores/` directory
2. For each store (matrix strategy):
   a. Install dependencies
   b. Run `npx tricky deploy --path ./stores/<store>`
   c. Creates/updates distribution branch (e.g., `dist/prod/main`)
```

```yaml
- name: Deploy Theme
  env:
    GITHUB_ACTOR: ${{ github.actor }}
    GITHUB_TOKEN: ${{ github.token }}
  run: |
    npx tricky deploy -v --path ./stores/${{ matrix.store }};
```

**Concurrency:** `store:<store>-branch:<branch>` ensures only one concurrent deployment or backfill per store/branch combination.

---

### Pull Request Preview Workflow

**File:** `.github/workflows/pull-request.yml`

**Triggers:** Pull request opened, reopened, or synchronized

**Process:**

```
1. Collect all stores from `stores/` directory
2. For each store (matrix strategy):
   a. Install dependencies
   b. Run build scripts for each layer
   b. Run `npx tricky preview` with PR-specific key/name
   c. Post preview links as PR comment
   d. Optionally run Lighthouse performance tests
```

```yaml
- name: Generate Preview Theme
  env:
    THEME_KEY: PR#${{ github.event.pull_request.number }}
    THEME_NAME: ${{ github.event.pull_request.title }}
    THEME_PATH: stores/${{ matrix.store }}
    SHOPIFY_CLI_THEME_TOKEN: ${{ secrets.SHOPIFY_CLI_THEME_TOKEN }}
  run: |
    npx tricky preview --path "$THEME_PATH" --key "$THEME_KEY" --name "$THEME_NAME";
```

**Theme Naming:** Themes are named `PR#<number>: <PR Title>`, making them easy to identify in the Shopify Admin.

**Concurrency:** `pr~<number>~preview~<store>` Ensures that only one preview theme build is active per pull request and store combination.

---

### Backfill Workflow

**File:** `.github/workflows/backfill.yml`

**Triggers:** Push to `dist/**` branches (by `shopify[bot]`)

**Process:**

```
1. Check if push is from shopify[bot] (Theme Editor sync)
2. Read `backfill.json` to determine source branch and path
3. Checkout the source branch
4. Run `npx tricky backfill` to sync changes
5. Commit and push updated files
```

```yaml
- name: Backfill Theme
  env:
    GITHUB_ACTOR: ${{ github.actor }}
    GITHUB_TOKEN: ${{ github.token }}
  run: |
    npx tricky backfill -v \
      --path ${{ needs.collect.outputs.path }} \
      --from ${{ needs.collect.outputs.from }};
```

**The Backfill Flow:**

```
Merchant edits in Theme Editor
        ↓
Shopify pushes to dist/base/main
        ↓
backfill.yml workflow triggers
        ↓
Reads backfill.json for source branch info
        ↓
Runs tricky backfill on source branch
        ↓
Commits changes to main branch
```

This ensures merchant changes in the Theme Editor are automatically synced back to the source repository.

---

## Development

### Shell Scripting with zx

Tricky leverages Google's [zx](https://github.com/google/zx) library to simplify shell scripting in JavaScript. Rather than using Node.js's verbose `child_process` APIs or external shell scripts, zx provides a clean, template-literal syntax for executing CLI commands directly in JavaScript:

```javascript
import { $, glob, tmpdir } from 'zx';

// Execute shell commands with template literals
await $`rsync -avm --include=${pattern} ${source}/ ${destination}/`;

// Chain commands naturally
const [branch] = await $`git branch --show-current`.lines();

// Use with async/await and error handling
try {
  await $`git check-ref-format --branch ${branchName}`.quiet();
} catch (e) {
  log.error(`Invalid branch name: ${branchName}`);
}
```

This approach allows Tricky to orchestrate underlying CLI tools like `rsync`, `git`, and `shopify` while keeping the codebase readable and maintainable. Key CLI operations powered by zx include:

| Operation | CLI Tool | Purpose |
|-----------|----------|---------|
| File sync | `rsync` | Efficiently copy and merge theme layers |
| Version control | `git` | Branch management, commits, and pushes |
| Theme operations | `shopify` | Dev server, theme push, and previews |
| Cleanup | `rm`, `cp` | Temporary directory management |

### Other Dependencies

In addition to `zx`, Tricky requires these dependencies (managed via `package.json`):

- **@clack/prompts** — Interactive CLI prompts
- **@shopify/cli** — Shopify CLI for theme operations
- **chokidar** — File system watcher
- **concurrently** — Parallel script execution
- **cosmiconfig** — Configuration file loader
- **got** — HTTP client for Shopify API

### Internal Modules

#### Theme Class

**File:** `src/theme.js`

The `Theme` class represents a buildable theme configuration:

```javascript
class Theme {
  label;           // Short identifier (e.g., 'base')
  name;            // Display name
  path;            // Filesystem path
  domains;         // { permanent, primary }
  patterns;        // Glob patterns for build
  backfill;        // Patterns or boolean for backfill
  branchNameTemplate;  // Distribution branch pattern
  extends;         // Array of parent Theme instances
  scripts;         // { build, dev }
}
```

**Key Methods:**

| Method | Description |
|--------|-------------|
| `build({ destination })` | Builds theme to destination directory |
| `backfillFrom({ source })` | Syncs files from source to theme path |
| `distBranchName(sourceBranch)` | Generates distribution branch name |
| `requiresBackfill()` | Returns true if any layer has backfill enabled |

#### Patterns

**File:** `src/patterns.js`

Pre-defined glob patterns for theme operations.

### Shopify API Client

**File:** `lib/api.js`

A lightweight Shopify Admin API client using the Theme Kit Access app:


### Verbose Logging

Use `--verbose` or `-v` to enable detailed logging:

```bash
npx tricky deploy -v
```

In CI environments, debug logging is automatically enabled.

### Local Testing

When running locally (non-CI), tricky will prompt for confirmation before:
- Pushing to remote branches
- Cleaning up temporary directories
- Committing backfill changes

### Temporary Directories for Builds

Tricky uses `zx`'s `tmpdir()` to create isolated build directories. They are typically generated in the system temp folder, so they will not be checked into version control, and clutter up the working directory. These are automatically cleaned up in CI and prompted for cleanup locally.
