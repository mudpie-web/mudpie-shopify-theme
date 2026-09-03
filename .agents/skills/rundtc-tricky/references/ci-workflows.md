# GitHub Actions CI Workflows

Tricky integrates with three GitHub Actions workflows. All workflows collect stores by globbing the `stores/` directory and run per-store via a matrix strategy.

---

## `deploy.yml` — Deploy to Distribution Branches

**Triggers:** Push to `main` or `env/**` branches

**What it does:**
1. Collects all store directories from `stores/`
2. For each store (matrix): installs deps, runs `npx tricky deploy`
3. Tricky compiles all layers, creates the dist branch if needed (`dist/<label>/<branch>`), and force-pushes the compiled theme
4. Shopify picks up the changes via its GitHub integration

**Key snippet:**
```yaml
- name: Deploy Theme
  env:
    GITHUB_ACTOR: ${{ github.actor }}
    GITHUB_TOKEN: ${{ github.token }}
  run: |
    npx tricky deploy -v --path ./stores/${{ matrix.store }};
```

**Concurrency key:** `store:<store>-branch:<branch>` — only one deploy or backfill runs at a time per store/branch.

---

## `pull-request.yml` — PR Preview Themes

**Triggers:** Pull request opened, reopened, or synchronized

**What it does:**
1. For each store: runs build scripts, then `npx tricky preview` with a PR-specific key and name
2. Posts preview and editor URLs as a PR comment
3. Optionally runs Lighthouse performance tests against the preview theme

**Key snippet:**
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

**Theme naming:** Themes appear in Shopify Admin as `PR#<number>: <PR Title>`. The `--key` flag ensures subsequent pushes update the same theme rather than creating a new one.

**Output variables written to `.env.preview`:**
- `PREVIEW_URL` — storefront preview link
- `EDITOR_URL` — Theme Editor link
- `PERFORMANCE_URLS` — JSON array of Lighthouse test URLs (if `performance.paths` is configured)

**Concurrency key:** `pr~<number>~preview~<store>` — one preview build per PR per store.

---

## `backfill.yml` — Sync Merchant Edits Back to Source

**Triggers:** Push to `dist/**` branches — but only when the pusher is `shopify[bot]`

**The flow:**
```
Merchant edits in Theme Editor
        ↓
Shopify pushes to dist/<label>/<branch>
        ↓
backfill.yml triggers
        ↓
Reads backfill.json (written by deploy) to find the source branch and store path
        ↓
Checks out source branch, runs tricky backfill
        ↓
Commits changed files (only those matching backfill patterns) to source branch
```

**`backfill.json`** is written to the dist branch by `tricky deploy`. It records the source branch and store path so the backfill workflow knows where to sync changes.

**Key snippet:**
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

**Backfill patterns** (configured in `tricky.config.js` per layer):
- `config/settings_data.json`
- `sections/*.json`
- `templates/*.json`

Files outside these patterns are never backfilled — they're considered "owned by code" and direct Theme Editor edits to them will be overwritten on the next deploy.
