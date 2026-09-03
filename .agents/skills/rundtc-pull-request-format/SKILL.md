---
name: rundtc-pull-request-format
description: >
  Generates pull request descriptions in the RunDTC format. Use this skill whenever the user asks to create a pull request, write or draft a PR description, open a PR, prepare changes for review, or submit a branch — even if they just say "make a PR" or "write up the PR". Always use this skill in preference to the default `gh pr create` approach when working in a RunDTC Shopify theme repository.
argument-hint: 'Optionally specify a base branch (default: main) or ask to create the PR immediately with `gh pr create`'
---

# RunDTC Pull Request Format

## Overview

This skill generates a structured PR description by reading the current branch's git history and diff, then populating the RunDTC PR template. The output is ready to paste into GitHub — or you can create the PR directly with `gh pr create`.

## Step 1: Gather git context

Run these commands to understand what changed:

```bash
# Current branch name (used to extract the Jira ticket)
git branch --show-current

# Commits on this branch not yet on main
git log main..HEAD --oneline

# Full diff of all changed files against main
git diff main

# List of changed files only (useful orientation before reading the full diff)
git diff main --name-only
```

Read through both the commit messages and the diff carefully — the diff is the ground truth for what actually changed.

## Step 2: Extract the Jira ticket

Look at the branch name for a ticket pattern. Common formats:

- `task/RST-40-some-description` → ticket `RST-40`
- `feat/RDTC-123-foo-bar` → ticket `RDTC-123`
- `fix/RST-7-fix-the-thing` → ticket `RST-7`

The pattern is: an uppercase project key (2–5 letters), a dash, and a number — e.g. `[A-Z]+-\d+`. If no ticket is found in the branch name, omit the Jira Ticket section entirely.

## Step 3: Compose the PR description

Follow the template below exactly. Each section is explained after its block.

---

### Jira Ticket *(omit entirely if no ticket found)*

```
## Jira Ticket
https://rundtc.atlassian.net/browse/TICKET-##
```

Replace `TICKET-##` with the extracted ticket identifier.

---

### Changelog

```
## Changelog

### Additions
- `path/to/new-file.ext`: What this file does or why it was added.

### Changes
- `path/to/changed-file.ext`: What changed and why.
  - Sub-bullet for a second distinct aspect of the same file change.

### Deletions
- `path/to/removed-file.ext`: Why this was removed.
```

- The audience is code reviewers and fellow developers.
- Use the format `` `path/to/file.ext`: Description. `` for each entry.
- Omit any subsection (Additions / Changes / Deletions) that has no entries.
- If a file change needs more than one sentence, use sub-bullets — one aspect per bullet.
- Think about the wider impact: how might these changes affect future development?

**Tone:** Plain, precise language. Bias toward brevity. Every sentence ends with a period.

---

### Impact Assessment

```
## Impact Assessment
- Scope: [one section / one page / sitewide / specific component]
- [Any behavioural differences between environments or Shopify sites]
- [What regression tests a reviewer should consider running]
```

Note the scope of the changes — is this one template, one feature, or the whole site? Flag any differences in behaviour across environments (development vs. production) or across sites. The purpose is to help reviewers plan regression testing.

---

### Smoke Tests

```
## Smoke Tests

### [Test Title]
1. Navigate to [URL or page].
2. Do [action].
3. Verify [expected result].
```

Write one or more smoke tests — quick, concrete steps a reviewer can follow to confirm the feature works. Each test needs:
- A title.
- A numbered list of steps.
- Links to the specific pages where the feature can be found.

Keep tests user-centric: think from the perspective of the end user (both business user and their customer). Cover viewport differences (mobile, tablet, desktop) only when the behaviour is functionally different. Include cases where bad input should produce an error. Note any third-party app integrations that might be affected.

Do not mention cross-browser testing.

---

## Step 4: Output

Keep the title under 70 characters. Derive it from the Jira ticket + a short summary of the work, e.g. `RST-40: Add currency and country selector`.

Present the full PR description inside a single fenced markdown block so the user can copy it directly.

## Tone and Style Reference

- Plain, precise language.
- Breadth over depth — cover all files, but keep each entry concise.
- Every sentence ends with a period.
- No first-person ("I added…") — write objectively.
