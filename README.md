# GitAxis

**An advanced Git and GitHub control center with AI-powered commit intelligence, built directly into VS Code.**

GitAxis brings the full power of Git and GitHub into a sleek sidebar panel. From staging files and committing with AI-generated messages to visualizing commit graphs, managing branches, running security scans, and viewing team analytics — all without leaving your editor.

---

## Table of Contents

- [Features](#features)
- [Installation](#installation)
- [Getting Started](#getting-started)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Development](#development)
- [Building](#building)
- [Contributing](#contributing)
- [License](#license)

---

## Features

### Core Git Operations (Phase 1)
- **Smart Status View** — See all modified, added, deleted, and untracked files at a glance
- **Stage and Unstage** — Stage individual files or stage all with one click
- **AI Commit Messages** — Generate conventional commit messages from your diff using OpenAI or local analysis
- **Push and Pull** — Push to and pull from remote with progress indicators
- **Branch Management** — Create, switch, and delete branches from the sidebar
- **GitHub Repos** — Browse and clone your GitHub repositories
- **Sensitive File Detection** — Warns before staging .env, .pem, credentials, and other sensitive files
- **GitHub Authentication** — Secure OAuth login with your GitHub account

### Advanced Git Operations (Phase 2)
- **Commit Graph** — Visual SVG-based commit history with branch lanes, merge edges, and HEAD indicators
- **Merge Preview** — Preview merge outcomes before executing: see conflicts, files to change, and commits ahead/behind
- **Merge Execution** — Merge branches directly from the UI with automatic refresh
- **Conflict Resolution** — View "ours" vs "theirs" content side-by-side and resolve conflicts inline
- **Pull Requests** — List, create, and merge GitHub PRs without leaving VS Code
- **Repository Management** — Rename, change visibility, or delete GitHub repositories
- **Organization Support** — Browse repos across your GitHub organizations

### AI-Powered Features (Phase 3)
- **Smart Workflow Assistant** — Context-aware next-action suggestions based on your Git state (staged files, conflicts, unpushed commits, branch age, etc.)
- **Git Strategy Suggestions** — Recommends branching models, cleanup actions, rebasing strategies, and tagging based on your repo history
- **Deep Security Scanner** — Pre-push scan of your diff for 15+ secret patterns: AWS keys, GitHub tokens, OpenAI keys, private keys, passwords, database URLs, bearer tokens, and more
- **Team Analytics Dashboard** — Contributor breakdowns, commit activity by day and hour, most changed files, and code churn visualization
- **Enhanced AI PR Descriptions** — Generate PR titles, bodies, change summaries, and labels from diff and commit history

---

## Installation

### From Source

1. Clone the repository:
   ```bash
   git clone https://github.com/AvTe/GitAxis.git
   cd GitAxis
   ```

2. Install dependencies:
   ```bash
   npm run install:all
   ```

3. Build the extension:
   ```bash
   npm run build
   ```

4. Press `F5` in VS Code to launch the Extension Development Host.

### From VSIX

1. Download the `.vsix` file from the [Releases](https://github.com/AvTe/GitAxis/releases) page.
2. In VS Code, open the Command Palette (`Ctrl+Shift+P`) and run `Extensions: Install from VSIX...`
3. Select the downloaded `.vsix` file.

---

## Getting Started

1. Open VS Code and click the **GitAxis** icon in the Activity Bar (left sidebar).
2. Click **Login with GitHub** to authenticate.
3. Open a folder containing a Git repository.
4. Use the tab navigation to access different features:

| Tab | Description |
|-----|-------------|
| Changes | Stage, unstage, commit, push, and pull |
| AI | Smart workflow assistant and Git strategy suggestions |
| Graph | Visual commit history with branch lanes |
| Branches | Create, switch, and delete branches |
| Merge | Preview and execute merges |
| Conflicts | Detect and resolve merge conflicts |
| Security | Pre-push security scan for secrets |
| Analytics | Team contribution stats and activity charts |
| Repos | Browse and clone GitHub repositories |
| Manage | Rename, update visibility, or delete repos |
| PRs | List, create, and merge pull requests |

---

## Architecture

```
Extension Host (Node.js)          Webview (React)
+---------------------------+     +---------------------------+
|                           |     |                           |
|  extension.ts             |     |  App.tsx                  |
|    - Activation           |     |    - State management     |
|    - Command registration |     |    - Tab routing          |
|    - Workspace listeners  |     |    - Message handler      |
|                           |     |                           |
|  SidebarProvider.ts       | <-> |  Components:              |
|    - Message routing      |     |    - ChangesPanel         |
|    - Error handling       |     |    - CommitGraph          |
|                           |     |    - BranchesPanel        |
|  Services:                |     |    - MergePanel           |
|    - GitService           |     |    - ConflictResolver     |
|    - GitHubService        |     |    - WorkflowAssistant    |
|    - AIService            |     |    - TeamAnalytics        |
|    - SmartMonitor         |     |    - SecurityScanPanel    |
|    - AuthManager          |     |    - PRPanel              |
+---------------------------+     +---------------------------+
         |                                    |
    postMessage() <-------- Message Bus ------> onDidReceiveMessage()
```

Communication between the extension host and the webview uses VS Code's `postMessage` API. The extension host runs Git commands via `simple-git`, calls GitHub's API via `@octokit/rest`, and generates AI suggestions via OpenAI or local heuristics.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Extension Host | TypeScript, Node.js |
| Git Operations | simple-git |
| GitHub API | @octokit/rest, @octokit/graphql |
| AI Provider | OpenAI API (optional), local heuristic fallback |
| Webview UI | React 18, TypeScript |
| Build (Extension) | esbuild |
| Build (Webview) | Vite |
| Styling | Vanilla CSS with custom design system |

---

## Project Structure

```
GitAxis/
  assets/                    # Extension icons (SVG, PNG)
  src/
    auth/
      AuthManager.ts         # GitHub OAuth authentication
    panels/
      DashboardPanel.ts      # Full-page dashboard panel
    providers/
      SidebarProvider.ts     # Sidebar webview provider + message routing
    services/
      AIService.ts           # AI commit, PR, workflow, security, strategy
      GitService.ts          # Git operations via simple-git
      GitHubService.ts       # GitHub API (repos, PRs, orgs)
      SmartMonitor.ts        # Background monitoring and reminders
    utils/
      webviewHelper.ts       # Webview HTML generation + CSP
    extension.ts             # Extension entry point
  webview-ui/
    src/
      components/
        ChangesPanel.tsx     # File staging, commit, push/pull
        CommitGraph.tsx      # SVG commit graph visualization
        BranchesPanel.tsx    # Branch CRUD
        MergePanel.tsx       # Merge preview and execution
        ConflictResolver.tsx # Side-by-side conflict resolution
        WorkflowAssistant.tsx # AI workflow + strategy suggestions
        TeamAnalytics.tsx    # Team stats and charts
        SecurityScanPanel.tsx # Pre-push security scanner
        PRPanel.tsx          # Pull request management
        ReposPanel.tsx       # GitHub repo browser
        RepoManagePanel.tsx  # Repo rename/visibility/delete
        LoginScreen.tsx      # GitHub login UI
        StatusBar.tsx        # Branch and user status
        NavTabs.tsx          # Tab navigation
        Toast.tsx            # Notification toasts
      vscodeApi.ts           # Shared VS Code API singleton
      App.tsx                # Main application component
      main.tsx               # React entry point
      index.css              # Complete design system
    vite.config.ts           # Vite build configuration
  package.json               # Extension manifest + scripts
  tsconfig.json              # TypeScript configuration
```

---

## Development

### Prerequisites

- Node.js 18+
- VS Code 1.85+
- Git
- GitHub CLI (`gh`) for authentication testing (optional)

### Setup

```bash
# Install all dependencies (root + webview)
npm run install:all

# Start development watchers
npm run watch
```

This runs both the extension and webview build in watch mode using `concurrently`.

### Debugging

1. Press `F5` in VS Code to launch the Extension Development Host.
2. The GitAxis sidebar appears in the Activity Bar.
3. Open a Git repository folder to see all features.
4. Use `Help > Toggle Developer Tools` in the Extension Development Host to debug the webview.

### Configuration

GitAxis settings can be configured in VS Code Settings:

| Setting | Default | Description |
|---------|---------|-------------|
| `gitaxis.ai.provider` | `openai` | AI provider: `openai` or `local` |
| `gitaxis.ai.apiKey` | *(empty)* | OpenAI API key for AI features |
| `gitaxis.ai.model` | `gpt-4o-mini` | OpenAI model to use |
| `gitaxis.commitReminder.enabled` | `true` | Enable smart commit reminders |
| `gitaxis.commitReminder.intervalMinutes` | `120` | Minutes before commit reminder |
| `gitaxis.security.warnSensitiveFiles` | `true` | Warn before staging sensitive files |

---

## Building

### Build Everything

```bash
npm run build
```

This builds both the extension (`esbuild`) and the webview UI (`vite`).

### Build Individually

```bash
# Extension only
npm run build:extension

# Webview only
npm run build:webview
```

### Package as VSIX

```bash
npm run package
```

---

## Keyboard Shortcuts

| Shortcut | Command |
|----------|---------|
| `Ctrl+Shift+G` | Open GitAxis Dashboard |
| `Ctrl+Shift+C` | AI Commit Suggestion |
| `Ctrl+Shift+P` | Smart Push |

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes using conventional commits
4. Push to your branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

**Built by [AvTe](https://github.com/AvTe)**
