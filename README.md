# Mudpie Shopify Theme

Welcome to the Mudpie Shopify Theme codebase. This repository is structured for maintainability and collaboration. Please use the following documentation to get started and contribute effectively.

This codebase is unique and distinct from traditional Shopify theme development, so great care should be taken to understand it and its conventions, in order to avoid unintended consequences or business impact.

Please read the following documentation in its entirety prior to starting development.

## 📑 Table of Contents
- 🏗️ [Architecture](#️-architecture)
  - 📁 [Directory Structure](#-directory-structure)
  - 🚚 [Build Process & Deployment](#-build-process--deployment)
  - 🧩 [Front End](#-front-end)
  - 📦 [Dev Containers](#-dev-containers)
    - 🐳 [Terminal Access](#-terminal-access)
  - 📝 [IDEs](#-ides)
- 🚀 [Getting Started](#-getting-started)
  - 📝 [Requirements](#-requirements)
  - 💻 [Local Environment Setup](#-local-environment-setup)
  - 🔑 [Log In to Shopify CLI](#-log-in-to-shopify-cli)
  - [Development Command Usage](#development-command-usage)
- 🤝 [Contributing](#-contributing)
  - 🏷️ [Starting a new ticket](#️-starting-a-new-ticket)
  - 🛠️ [Ticket Implementation](#️-ticket-implementation)
  - 📬 [Handing off for Code Review](#-handing-off-for-code-review)
  - 📬 [Handing off for Quality Assurance](#-handing-off-for-quality-assurance)

## 🏗️ Architecture

### 📁 Directory Structure
This project is organized as a monorepo, containing several co-located private node packages in a single repository. This structure allows for multi-store deployment from a single codebase, and an easier-to-understand hierarchy of npm package dependencies.

```
├── packages/              # Shared packages and tooling
│   └── tricky/            # CLI for theme development orchestration
├── stores/                # Shop-specific files (i.e.: JSON settings and templates)
│   └── rundtc-prod/       # Production store templates and settings
├── themes/                # Theme source code
│   └── base/              # Shared code deployed to all shops
```

### 🚚 Build Process & Deployment
The theme is generated via a build process, orchestrated by `tricky`, a CLI for theme development and deployment. It provides the following benefits:
- Easy-to-use [DX](https://en.wikipedia.org/wiki/User_experience#Developer_experience).
  - Developers only have to run `npm run dev` for day-to-day development.
  - No need to push/pull themes.
- Git-based development workflow
  - A Netlify-like deployment process
- Rich Pull Request functionality
  - Preview Links for stakeholders
  - Automated Lighthouse scoring
- Strong CI/CD Automation
  - Merges to `main` are automatically deployed to [Github-linked themes](https://shopify.dev/docs/storefronts/themes/tools/github).
  - Changes made by editors are backfilled to source control.

With all of this automation and build tooling, developers need to be aware of the following:
- Build products (i.e. compiled Javascript) are not committed to repository.
- Using Shopify's Code Editor to edit Liquid files or assets is discouraged because those files are overwritten every time a deployment occurs.

### 🧩 Front End
- Liquid [Theme Blocks](https://shopify.dev/docs/storefronts/themes/architecture/blocks#theme-blocks).
- [Tailwind CSS](https://tailwindcss.com/) for styling
- [Alpine.js](https://alpinejs.dev/) for interactivity.
  - Refer to [Alpine.js Resources](docs/alpine-resources.md) for comprehensive documentation and best practices.

#### 🧰 Front End Tooling
- Rollup for Javascript compilation.
- ESLint automatically maintains code style.

### 📦 Dev Containers
This project leverages Dev Containers for its default setup. Although it is possible to run this project on Linux and Mac environments, Dev Containers are highly recommended for the ease with which new developers can be onboarded without installing and managing multiple versions of dependencies, such as Node.

Due to some of `tricky`'s underlying dependencies, Dev Containers are a requirement for developers on Windows.

#### 🐳 Terminal Access
Because the Dev Container is an environment isolated from your host machine, any commands that you would want to run in a terminal must be done so in a shell running inside the container. VS Code automates this for you, so if you use the integrated Terminal, it will automatically run commands inside the container.

However, if you prefer to use a terminal client separate from VS Code, you can run `npm run attach` from the project root. This should automatically find the correct container and attach you to it.

To disconnect from the container, use the `exit` command.

However, if the above script doesn't work for some reason, you can follow these steps to attach to the container manually:
1. Run `docker ps` to find the container ID of the running Dev Container.
    - Note: the output of `docker ps` is very wide, you may need to resize your terminal window for the table to display correctly.
    - You can identify the right container by the image name, wich should be named something like `vsc-rundtc-theme-<random-id>`.
    - Once you have identified the right image, copy the container ID, which should be the first column of the table.
1. Run `docker exec -it <container_id> /bin/bash` to attach to the container.


### 📝 IDEs
VSCode is the default and recommended editor, due to strong Dev Container support and recommended Extensions. However, none of the development process is inherently dependant on it; you can drop down solely to a command line and `vim` if you so choose.


## 🚀 Getting Started

### 📝 Requirements
* [VSCode](https://code.visualstudio.com/)
* [Docker](https://docs.docker.com/engine/install/)
* [VScode Dev Containers](https://code.visualstudio.com/docs/devcontainers/tutorial)

### 💻 Local Environment Setup
1. [Create a Docker account](https://app.docker.com/signup), if you don't already have one.
    - Ensure you have a verified email address before completing the steps below.
1. Ensure you've set up [VScode Dev Containers](https://code.visualstudio.com/docs/devcontainers/containers#_installation), and have completed [the tutorial](https://code.visualstudio.com/docs/devcontainers/tutorial).
1. Clone this repository.
1. Open the cloned directory with VSCode.
1. Click on the prompt in the lower right-hand corner of the screen to open the directory in a container.
    * Note: if you are not prompted, open the Command Palette, and type: `Dev Containers: Reopen in Container`
    * Note: If you prefer to use a terminal client separate from VSCode, see [Terminal Access](#-terminal-access).

### 🔑 Log In to Shopify CLI
For each available environment:
1. Run `npm run dev`.
1. Choose the environment
    - Take note of it, as you will need to copy the storefront password
1. Choose either syncing method.
1. Wait for prompt to log in via Shopify CLI, and complete auth flow in your browser.
1. Copy the password

### Development Command Usage
Run `npm run dev` is a long-running task that orchestrates all of the underlying theme build, watch, and deployment commands.

When you run it, it will ask for the following input:
1. The environment you wish to develop against.
1. Whether you want your local theme to stay in sync with changes made via the Shopify Theme Editor.

It will then build the theme and display preview links.
- As you develop, the logs will quickly push the preview links out of the terminal buffer; use the following keys to access the links again:
  - `p`: Shopify-hosted preview
  - `e`: Theme Editor
  - `g`: Gift cards
  - `t`: Localhost-based theme

Note: You may use the localhost-based link to take advantage of hot-reloading, but it can be occasionally unreliable. If something isn't working as expected use the Shopify-hosted preview link instead.


## 🤝 Contributing

### 🏷️ Starting a new ticket
1. Ensure you have a JIRA ticket for your task, with well-defined acceptance criteria and technical approach.
1. Create a new branch with the following naming convention: `<type>/short-name-MUDSHOP-#`. Examples:
   * Story: `story/new-survey-MUDSHOP-111`
   * Bug Fix: `bug/pdp-flashing-issue-MUDSHOP-222`
   * Task: `task/css-cleanup-MUDSHOP-333`
     - If task does not have a JIRA ticket, use `task/short-name-YYYY-MM-DD` instead.
1. Run `npm run dev`

### 🛠️ Ticket Implementation
- Refer to [Coding Standards](.github/instructions).
- Follow [Commit Message Guidelines](docs/commit-messages.md).
  - Leverage `Generate Commit Message with Copilot` in the VS Code Source Control Panel.
- Create a [Draft Pull Request](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests#draft-pull-requests) so that the team can review and provide feedback during development.

### 📬 Handing off for Code Review
1. If you haven't already, create a Draft Pull Request.
1. Fill out the pull request template.
    - See [Pull Request Instructions](docs/pull-requests.md) for guidance.
    - Leverage pre-built Copilot prompt to generate a pull request description locally that you can copy and paste. Either:
      - From the Command Palette, run: `Chat: Run Prompt...`, then choose `write-pr-description`; or
      - Use the `/write-pr-description` command in the Chat panel.
1. Set Draft Pull Request to "Ready for Review".
1. Notify Lead Developers via Slack with a link to the pull request.

### 📬 Handing off for Quality Assurance
1. Copy the following from your pull request:
    - Impact Statement
    - Preview Links
    - Smoke Tests
1. Paste the above into a ticket comment.
