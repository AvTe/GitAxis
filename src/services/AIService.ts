// ─────────────────────────────────────────────────────────────────────────────
// GitAxis — AI Service (Phase 3: Advanced Intelligence)
// AI-powered commit intelligence, PR descriptions, workflow suggestions,
// security scanning, team analytics, and git strategy recommendations
// ─────────────────────────────────────────────────────────────────────────────
import * as vscode from "vscode";

export interface CommitSuggestion {
    type: "feat" | "fix" | "refactor" | "chore" | "docs" | "style" | "test" | "perf" | "ci";
    message: string;
    description: string;
    branchSuggestion?: string;
    warnings: string[];
}

export interface PRSuggestion {
    title: string;
    body: string;
    labels: string[];
}

export interface WorkflowAction {
    id: string;
    icon: string;
    title: string;
    description: string;
    priority: "high" | "medium" | "low";
    action: string;
    actionData?: any;
    category: "git" | "review" | "security" | "workflow";
}

export interface SecurityFinding {
    severity: "critical" | "high" | "medium" | "low";
    icon: string;
    title: string;
    file: string;
    line: number;
    snippet: string;
    suggestion: string;
}

export interface GitStrategy {
    icon: string;
    title: string;
    description: string;
    commands: string[];
    reasoning: string;
}

export interface AuthorStats {
    name: string;
    email: string;
    commits: number;
    percentage: number;
    latestCommit: string;
    firstCommit: string;
}

export interface TeamStats {
    totalCommits: number;
    authors: AuthorStats[];
    commitsByDay: { day: string; count: number }[];
    commitsByHour: number[];
    avgCommitsPerDay: number;
    topFiles: { file: string; changes: number }[];
    codeChurn: { additions: number; deletions: number };
}

export class AIService {
    // ═════════════════════════════════════════════════════════════════
    // Commit Message Suggestion
    // ═════════════════════════════════════════════════════════════════

    async suggestCommitMessage(diff: string): Promise<CommitSuggestion> {
        const config = vscode.workspace.getConfiguration("gitaxis.ai");
        const provider = config.get<string>("provider", "openai");
        const apiKey = config.get<string>("apiKey", "");
        const model = config.get<string>("model", "gpt-4o-mini");

        if (!apiKey) {
            return this.localAnalysis(diff);
        }

        try {
            if (provider === "openai") {
                return await this.openAISuggest(diff, apiKey, model);
            }
            return this.localAnalysis(diff);
        } catch (err: any) {
            vscode.window.showWarningMessage(
                `GitAxis AI: Falling back to local analysis — ${err.message}`
            );
            return this.localAnalysis(diff);
        }
    }

    // ═════════════════════════════════════════════════════════════════
    // PR Description
    // ═════════════════════════════════════════════════════════════════

    async suggestPRDescription(
        diff: string,
        commits: string[],
        baseBranch: string,
        headBranch: string
    ): Promise<PRSuggestion> {
        const config = vscode.workspace.getConfiguration("gitaxis.ai");
        const apiKey = config.get<string>("apiKey", "");
        const model = config.get<string>("model", "gpt-4o-mini");

        if (!apiKey) {
            return this.localPRSuggestion(commits, headBranch);
        }

        try {
            return await this.openAIPRSuggest(diff, commits, baseBranch, headBranch, apiKey, model);
        } catch {
            return this.localPRSuggestion(commits, headBranch);
        }
    }

    /** Enhanced AI PR description with commit context */
    async generateAIPRDescription(
        diff: string,
        commits: { message: string; author: string }[],
        baseBranch: string,
        headBranch: string
    ): Promise<PRSuggestion> {
        const config = vscode.workspace.getConfiguration("gitaxis.ai");
        const apiKey = config.get<string>("apiKey", "");
        const model = config.get<string>("model", "gpt-4o-mini");

        const localResult = this.enhancedLocalPRDescription(commits, headBranch, diff);

        if (!apiKey) {
            return localResult;
        }

        try {
            const truncatedDiff = diff.length > 6000 ? diff.substring(0, 6000) + "\n... (truncated)" : diff;

            const response = await fetch("https://api.openai.com/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    model,
                    messages: [
                        {
                            role: "system",
                            content: `You are a senior developer writing a PR description. Respond ONLY with valid JSON:
{
  "title": "concise PR title in conventional commit format",
  "body": "markdown with ## Changes, ## Impact, ## Testing checklist",
  "labels": ["labels like feat, bugfix, docs"]
}`,
                        },
                        {
                            role: "user",
                            content: `Branch: ${headBranch} → ${baseBranch}\n\nCommits:\n${commits.map((c) => `- ${c.message} (by ${c.author})`).join("\n")}\n\nDiff:\n${truncatedDiff}`,
                        },
                    ],
                    temperature: 0.3,
                    max_tokens: 1200,
                }),
            });

            if (!response.ok) { throw new Error("API error"); }
            const data = await response.json() as any;
            const content = data.choices[0]?.message?.content || "";
            try { return JSON.parse(content); } catch { return localResult; }
        } catch {
            return localResult;
        }
    }

    analyzeFileGroups(files: { path: string; status: string }[]): string[][] {
        const groups: Map<string, string[]> = new Map();
        for (const file of files) {
            const dir = file.path.split("/").slice(0, -1).join("/") || "root";
            if (!groups.has(dir)) { groups.set(dir, []); }
            groups.get(dir)!.push(file.path);
        }
        return Array.from(groups.values()).filter((g) => g.length > 1);
    }

    securityScan(diff: string): string[] {
        const warnings: string[] = [];
        const patterns = [
            { regex: /(?:password|passwd|pwd)\s*[=:]\s*['"][^'"]+['"]/gi, msg: "Possible hardcoded password detected" },
            { regex: /(?:api[_-]?key|apikey)\s*[=:]\s*['"][^'"]+['"]/gi, msg: "Possible API key detected in code" },
            { regex: /(?:secret|token)\s*[=:]\s*['"][^'"]+['"]/gi, msg: "Possible secret/token detected in code" },
            { regex: /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/g, msg: "Private key detected in code!" },
            { regex: /(?:aws_access_key_id|aws_secret_access_key)\s*[=:]/gi, msg: "AWS credentials detected" },
            { regex: /(?:AKIA[0-9A-Z]{16})/g, msg: "AWS Access Key ID detected" },
        ];
        for (const { regex, msg } of patterns) {
            if (regex.test(diff)) { warnings.push(`🚨 ${msg}`); }
        }
        return warnings;
    }

    // ═════════════════════════════════════════════════════════════════
    // Phase 3: Smart Workflow Assistant
    // ═════════════════════════════════════════════════════════════════

    generateWorkflowSuggestions(context: {
        changes: any[];
        currentBranch: string;
        branches: any[];
        isGitRepo: boolean;
        hasUpstream: boolean;
        lastCommitAge: number;
        stagedCount: number;
        unstagedCount: number;
        untrackedCount: number;
        conflictCount: number;
    }): WorkflowAction[] {
        const actions: WorkflowAction[] = [];

        if (!context.isGitRepo) {
            actions.push({
                id: "init-repo", icon: "🚀", title: "Initialize Git Repository",
                description: "Start tracking changes with Git",
                priority: "high", action: "git:init", category: "git",
            });
            return actions;
        }

        if (context.conflictCount > 0) {
            actions.push({
                id: "resolve-conflicts", icon: "💥",
                title: `Resolve ${context.conflictCount} conflict(s)`,
                description: "Merge conflicts need resolution before continuing",
                priority: "high", action: "nav:conflicts", category: "git",
            });
        }

        if (context.stagedCount > 0) {
            actions.push({
                id: "commit-staged", icon: "✅",
                title: `Commit ${context.stagedCount} staged file(s)`,
                description: "Files are staged and ready to commit",
                priority: "high", action: "nav:changes", category: "git",
            });
        }

        if (context.unstagedCount > 0) {
            actions.push({
                id: "stage-changes", icon: "📦",
                title: `Stage ${context.unstagedCount} modified file(s)`,
                description: "Review and stage changes for commit",
                priority: "medium", action: "git:stageAll", category: "git",
            });
        }

        if (context.untrackedCount > 0) {
            actions.push({
                id: "add-untracked", icon: "📝",
                title: `${context.untrackedCount} untracked file(s) detected`,
                description: "Add new files to version control",
                priority: "low", action: "git:stageAll", category: "git",
            });
        }

        if (context.changes.length > 0) {
            actions.push({
                id: "security-scan", icon: "🛡️",
                title: "Run Security Scan",
                description: "Check for secrets & sensitive data before pushing",
                priority: "medium", action: "ai:deepSecurityScan", category: "security",
            });
        }

        if (!context.hasUpstream && context.currentBranch !== "main" && context.currentBranch !== "master") {
            actions.push({
                id: "push-upstream", icon: "🌐",
                title: `Push "${context.currentBranch}" to remote`,
                description: "Set up upstream tracking for this branch",
                priority: "medium", action: "git:pushUpstream", category: "git",
            });
        }

        if (context.lastCommitAge > 120 && context.changes.length > 0) {
            actions.push({
                id: "commit-reminder", icon: "⏰",
                title: "It's been a while since your last commit",
                description: `${Math.floor(context.lastCommitAge / 60)}h since last commit. Consider committing.`,
                priority: "low", action: "nav:changes", category: "workflow",
            });
        }

        if (context.currentBranch !== "main" && context.currentBranch !== "master" && context.currentBranch !== "develop") {
            actions.push({
                id: "create-pr", icon: "🔀",
                title: "Create Pull Request",
                description: `Open a PR from ${context.currentBranch} to main`,
                priority: "low", action: "nav:prs", category: "review",
            });
        }

        if (actions.length === 0) {
            actions.push({
                id: "all-clean", icon: "✨",
                title: "Working tree is clean",
                description: "No pending changes — you're all caught up!",
                priority: "low", action: "", category: "workflow",
            });
        }

        return actions.sort((a, b) => {
            const p = { high: 0, medium: 1, low: 2 };
            return p[a.priority] - p[b.priority];
        });
    }

    // ═════════════════════════════════════════════════════════════════
    // Phase 3: Deep Security Scanner
    // ═════════════════════════════════════════════════════════════════

    deepSecurityScan(diff: string): SecurityFinding[] {
        const findings: SecurityFinding[] = [];
        const lines = diff.split("\n");
        let currentFile = "";
        let lineNum = 0;

        const scanPatterns: { regex: RegExp; severity: SecurityFinding["severity"]; title: string; suggestion: string }[] = [
            { regex: /-----BEGIN (?:RSA |EC |DSA )?PRIVATE KEY-----/, severity: "critical", title: "Private Key Exposed", suggestion: "Remove and rotate this key immediately. Use environment variables." },
            { regex: /AKIA[0-9A-Z]{16}/, severity: "critical", title: "AWS Access Key ID", suggestion: "Rotate this AWS key. Use IAM roles or environment variables." },
            { regex: /(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{36,}/, severity: "critical", title: "GitHub Token Detected", suggestion: "Revoke this token. Use GitHub secrets." },
            { regex: /sk-[A-Za-z0-9]{32,}/, severity: "critical", title: "OpenAI API Key", suggestion: "Rotate the key. Store in .env." },
            { regex: /(?:password|passwd|pwd)\s*[=:]\s*['"][^'"]{4,}['"]/, severity: "high", title: "Hardcoded Password", suggestion: "Use environment variables or a secrets manager." },
            { regex: /(?:api[_-]?key|apikey)\s*[=:]\s*['"][^'"]{8,}['"]/, severity: "high", title: "API Key in Code", suggestion: "Move to environment variables." },
            { regex: /(?:secret|token)\s*[=:]\s*['"][^'"]{8,}['"]/, severity: "high", title: "Secret/Token in Code", suggestion: "Use a secrets manager." },
            { regex: /(?:aws_secret_access_key)\s*[=:]\s*['"]?[A-Za-z0-9/+=]{30,}/, severity: "critical", title: "AWS Secret Key", suggestion: "Rotate immediately. Use IAM roles." },
            { regex: /mongodb(?:\+srv)?:\/\/[^:]+:[^@]+@/, severity: "high", title: "MongoDB Connection with Credentials", suggestion: "Use environment variables for connection strings." },
            { regex: /(?:postgres|mysql|redis):\/\/[^:]+:[^@]+@/, severity: "high", title: "Database URL with Credentials", suggestion: "Move database URLs to environment variables." },
            { regex: /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/, severity: "low", title: "IP Address Found", suggestion: "Consider if this IP should be in source code." },
            { regex: /(?:slack|discord)\.(?:com|gg)\/[A-Za-z0-9]+/, severity: "medium", title: "Webhook/Invite URL", suggestion: "Webhook URLs should be stored as environment variables." },
            { regex: /Bearer\s+[A-Za-z0-9\-._~+/]+=*/, severity: "high", title: "Bearer Token in Code", suggestion: "Remove hardcoded tokens." },
            { regex: /TODO.*(?:hack|temp|fix|remove|workaround)/i, severity: "low", title: "Technical Debt Marker", suggestion: "Address this TODO before merging." },
        ];

        for (const line of lines) {
            const fileMatch = line.match(/^\+\+\+ b\/(.+)/);
            if (fileMatch) { currentFile = fileMatch[1]; lineNum = 0; continue; }

            const hunkMatch = line.match(/^@@ -\d+(?:,\d+)? \+(\d+)/);
            if (hunkMatch) { lineNum = parseInt(hunkMatch[1], 10); continue; }

            if (line.startsWith("+") && !line.startsWith("+++")) {
                const content = line.substring(1);
                for (const { regex, severity, title, suggestion } of scanPatterns) {
                    if (regex.test(content)) {
                        findings.push({
                            severity,
                            icon: severity === "critical" ? "🔴" : severity === "high" ? "🟠" : severity === "medium" ? "🟡" : "🔵",
                            title,
                            file: currentFile || "unknown",
                            line: lineNum,
                            snippet: content.trim().substring(0, 80) + (content.length > 80 ? "..." : ""),
                            suggestion,
                        });
                    }
                }
                lineNum++;
            }
        }

        const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        findings.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
        return findings;
    }

    // ═════════════════════════════════════════════════════════════════
    // Phase 3: Git Strategy Suggestions
    // ═════════════════════════════════════════════════════════════════

    suggestStrategies(context: {
        currentBranch: string;
        branches: any[];
        totalCommits: number;
        hasRemote: boolean;
        hasUnpushed: boolean;
        changeCount: number;
    }): GitStrategy[] {
        const strategies: GitStrategy[] = [];
        const branchNames = context.branches.map((b: any) => b.name);

        if ((context.currentBranch === "main" || context.currentBranch === "master") && context.changeCount > 0) {
            strategies.push({
                icon: "🌿",
                title: "Create a Feature Branch",
                description: "You're working directly on main. Create a feature branch to isolate work.",
                commands: ["git checkout -b feature/your-feature-name", "git add .", 'git commit -m "feat: your changes"', "git push -u origin feature/your-feature-name"],
                reasoning: "Feature branches keep main stable and enable code review via PRs.",
            });
        }

        if (context.branches.length > 5) {
            strategies.push({
                icon: "🧹",
                title: "Clean Up Stale Branches",
                description: `You have ${context.branches.length} branches. Consider deleting merged ones.`,
                commands: ['git branch --merged | grep -v "main\\|master\\|develop" | xargs git branch -d', "git remote prune origin"],
                reasoning: "Too many branches makes the repository hard to navigate.",
            });
        }

        if (!branchNames.includes("develop") && context.totalCommits > 20) {
            strategies.push({
                icon: "🔄",
                title: "Adopt Gitflow Workflow",
                description: "Use develop, feature, release, and hotfix branches.",
                commands: ["git checkout -b develop", "git push -u origin develop", "# Features: git checkout -b feature/name develop", "# Releases: git checkout -b release/v1.0 develop"],
                reasoning: "Gitflow provides a robust branching model for teams.",
            });
        }

        if (context.hasUnpushed) {
            strategies.push({
                icon: "📤",
                title: "Push Your Local Commits",
                description: "You have unpushed commits. Push to synchronize.",
                commands: [`git push origin ${context.currentBranch}`],
                reasoning: "Unpushed commits can lead to divergence and merge conflicts.",
            });
        }

        if (context.currentBranch !== "main" && context.currentBranch !== "master" && context.currentBranch !== "develop") {
            strategies.push({
                icon: "📐",
                title: "Rebase onto Main",
                description: "Keep your feature branch up-to-date with main.",
                commands: ["git fetch origin", "git rebase origin/main", "# If conflicts: resolve, then git rebase --continue"],
                reasoning: "Rebasing creates a cleaner, linear history.",
            });

            strategies.push({
                icon: "🗜️",
                title: "Squash Commits Before Merge",
                description: "Clean up commit history by squashing.",
                commands: ["git rebase -i HEAD~<number>", "# Change 'pick' to 'squash'", "git push --force-with-lease"],
                reasoning: "Squashed commits create cleaner PRs.",
            });
        }

        if (context.totalCommits > 10 && (context.currentBranch === "main" || context.currentBranch === "master")) {
            strategies.push({
                icon: "🏷️",
                title: "Create a Release Tag",
                description: "Tag your current commit for versioning.",
                commands: ['git tag -a v1.0.0 -m "Release v1.0.0"', "git push origin v1.0.0"],
                reasoning: "Tags mark specific points in history for releases.",
            });
        }

        return strategies;
    }

    // ═════════════════════════════════════════════════════════════════
    // Private: OpenAI
    // ═════════════════════════════════════════════════════════════════

    private async openAISuggest(diff: string, apiKey: string, model: string): Promise<CommitSuggestion> {
        const truncatedDiff = diff.length > 8000 ? diff.substring(0, 8000) + "\n... (truncated)" : diff;
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
                model,
                messages: [
                    { role: "system", content: `You are a Git commit message expert. Respond in JSON: { "type": "feat|fix|refactor|chore|docs|style|test|perf|ci", "message": "short (max 72 chars)", "description": "longer description", "branchSuggestion": "optional", "warnings": [] }` },
                    { role: "user", content: `Analyze this diff:\n\n${truncatedDiff}` },
                ],
                temperature: 0.3,
                max_tokens: 500,
            }),
        });
        if (!response.ok) { throw new Error(`OpenAI API error: ${response.statusText}`); }
        const data = await response.json() as any;
        const content = data.choices[0]?.message?.content || "";
        try {
            const parsed = JSON.parse(content);
            return { type: parsed.type || "chore", message: parsed.message || "update code", description: parsed.description || "", branchSuggestion: parsed.branchSuggestion, warnings: [...(parsed.warnings || []), ...this.securityScan(diff)] };
        } catch { return this.localAnalysis(diff); }
    }

    private async openAIPRSuggest(diff: string, commits: string[], baseBranch: string, headBranch: string, apiKey: string, model: string): Promise<PRSuggestion> {
        const truncatedDiff = diff.length > 6000 ? diff.substring(0, 6000) + "\n... (truncated)" : diff;
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
                model,
                messages: [
                    { role: "system", content: `You are a PR description expert. Respond in JSON: { "title": "PR title", "body": "markdown with ## Changes, ## Testing, ## Notes", "labels": [] }` },
                    { role: "user", content: `Branch: ${headBranch} → ${baseBranch}\n\nCommits:\n${commits.join("\n")}\n\nDiff:\n${truncatedDiff}` },
                ],
                temperature: 0.3,
                max_tokens: 1000,
            }),
        });
        if (!response.ok) { throw new Error(`OpenAI API error: ${response.statusText}`); }
        const data = await response.json() as any;
        const content = data.choices[0]?.message?.content || "";
        try { return JSON.parse(content); } catch { return this.localPRSuggestion(commits, headBranch); }
    }

    // ═════════════════════════════════════════════════════════════════
    // Private: Local Analysis
    // ═════════════════════════════════════════════════════════════════

    private localAnalysis(diff: string): CommitSuggestion {
        const warnings = this.securityScan(diff);
        const lines = diff.split("\n");
        let additions = 0, deletions = 0;
        const fileTypes = new Set<string>();
        for (const line of lines) {
            if (line.startsWith("+") && !line.startsWith("+++")) { additions++; }
            if (line.startsWith("-") && !line.startsWith("---")) { deletions++; }
            const fileMatch = line.match(/^\+\+\+ b\/(.+)/);
            if (fileMatch) { fileTypes.add(fileMatch[1].split(".").pop() || ""); }
        }
        let type: CommitSuggestion["type"] = "chore";
        if (fileTypes.has("md") || fileTypes.has("txt") || fileTypes.has("rst")) { type = "docs"; }
        else if (fileTypes.has("test") || fileTypes.has("spec")) { type = "test"; }
        else if (deletions > additions * 2) { type = "refactor"; }
        else if (additions > deletions * 3) { type = "feat"; }
        else if (additions < 20 && deletions < 20) { type = "fix"; }
        const message = `${type}: update ${fileTypes.size > 0 ? Array.from(fileTypes).join(", ") + " files" : "code"}`;
        return { type, message, description: `${additions} additions, ${deletions} deletions across ${fileTypes.size} file type(s)`, warnings };
    }

    private localPRSuggestion(commits: string[], headBranch: string): PRSuggestion {
        const title = headBranch.replace(/[-_/]/g, " ").replace(/^\w/, (c) => c.toUpperCase());
        const body = `## Changes\n\n${commits.map((c) => `- ${c}`).join("\n")}\n\n## Testing\n\n- [ ] Tests pass\n- [ ] Manual testing done\n\n## Notes\n\n_Auto-generated by GitAxis_`;
        return { title, body, labels: [] };
    }

    private enhancedLocalPRDescription(commits: { message: string; author: string }[], headBranch: string, diff: string): PRSuggestion {
        const branchParts = headBranch.replace(/[-_/]/g, " ").split(" ");
        const branchType = ["feat", "fix", "hotfix", "release", "chore", "refactor"].includes(branchParts[0]?.toLowerCase()) ? branchParts[0].toLowerCase() : "update";
        const branchName = branchParts.slice(branchType !== "update" ? 1 : 0).join(" ");
        const title = `${branchType}: ${branchName || headBranch}`.replace(/^\w/, (c) => c.toUpperCase());
        const filesChanged = (diff.match(/^\+\+\+ b\/.+$/gm) || []).map((l) => l.replace("+++ b/", ""));
        const additions = (diff.match(/^\+[^+]/gm) || []).length;
        const deletions = (diff.match(/^-[^-]/gm) || []).length;
        const testFiles = filesChanged.filter((f) => f.includes("test") || f.includes("spec"));
        const labels: string[] = [];
        if (branchType === "feat" || additions > deletions * 2) labels.push("enhancement");
        if (branchType === "fix" || branchType === "hotfix") labels.push("bug");
        if (testFiles.length > 0) labels.push("tests");
        const body = [
            `## Changes`, ``, ...commits.map((c) => `- ${c.message}`), ``,
            `## Summary`, ``, `| Metric | Value |`, `|--------|-------|`,
            `| Files Changed | ${filesChanged.length} |`, `| Additions | +${additions} |`, `| Deletions | -${deletions} |`, ``,
            `## Testing`, ``, `- [ ] Unit tests pass`, `- [ ] Manual testing done`, ``,
            `## Notes`, ``, `_Auto-generated by GitAxis AI_ 🧭`,
        ].join("\n");
        return { title, body, labels };
    }
}
