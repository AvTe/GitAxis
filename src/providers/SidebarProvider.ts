// ─────────────────────────────────────────────────────────────────────────────
// GitAxis — Sidebar Webview Provider
// Hosts the React-based sidebar UI
// ─────────────────────────────────────────────────────────────────────────────
import * as vscode from "vscode";
import { AuthManager } from "../auth/AuthManager";
import { GitService } from "../services/GitService";
import { GitHubService } from "../services/GitHubService";
import { AIService } from "../services/AIService";
import { getWebviewContent } from "../utils/webviewHelper";

export class SidebarProvider implements vscode.WebviewViewProvider {
    private view?: vscode.WebviewView;
    private extensionUri: vscode.Uri;
    private context: vscode.ExtensionContext;
    private authManager: AuthManager;
    private gitService: GitService;
    private githubService: GitHubService;
    private aiService: AIService;

    constructor(
        extensionUri: vscode.Uri,
        context: vscode.ExtensionContext,
        authManager: AuthManager,
        gitService: GitService,
        githubService: GitHubService,
        aiService: AIService
    ) {
        this.extensionUri = extensionUri;
        this.context = context;
        this.authManager = authManager;
        this.gitService = gitService;
        this.githubService = githubService;
        this.aiService = aiService;
    }

    resolveWebviewView(
        webviewView: vscode.WebviewView,
        _context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken
    ): void {
        this.view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [
                vscode.Uri.joinPath(this.extensionUri, "dist"),
                vscode.Uri.joinPath(this.extensionUri, "webview-ui", "dist"),
                vscode.Uri.joinPath(this.extensionUri, "assets"),
            ],
        };

        webviewView.webview.html = getWebviewContent(
            webviewView.webview,
            this.extensionUri,
            "sidebar"
        );

        // Handle messages from webview
        webviewView.webview.onDidReceiveMessage(
            async (message) => {
                await this.handleMessage(message);
            },
            undefined,
            this.context.subscriptions
        );

        // Send initial state
        this.sendInitialState();
    }

    /** Send a message to the webview */
    postMessage(message: any): void {
        if (this.view) {
            this.view.webview.postMessage(message);
        }
    }

    /** Refresh the UI state */
    public refresh(): void {
        this.sendInitialState();
    }

    /** Send initial auth and git state */
    private async sendInitialState(): Promise<void> {
        // Check auth
        const token = await this.authManager.getToken();
        const loggedIn = !!token;
        let user = null;
        if (loggedIn) {
            user = await this.authManager.getUserInfo();
        }

        this.postMessage({
            type: "init",
            data: {
                loggedIn,
                user,
                isGitRepo: await this.gitService.isGitRepo(),
                currentBranch: await this.gitService.getCurrentBranch(),
            },
        });

        // If logged in, send repos
        if (loggedIn) {
            try {
                const repos = await this.githubService.getRepositories();
                this.postMessage({ type: "repos:list", data: repos });
            } catch {
                // Silent fail on initial load
            }
        }

        // Send file changes
        if (await this.gitService.isGitRepo()) {
            const changes = await this.gitService.getStatus();
            this.postMessage({ type: "changes:list", data: changes });

            const log = await this.gitService.getLog(20);
            this.postMessage({ type: "commits:list", data: log });

            const branches = await this.gitService.getBranches();
            this.postMessage({ type: "branches:list", data: branches });
        }
    }

    /** Handle messages from the webview */
    private async handleMessage(message: any): Promise<void> {
        const { type, data } = message;

        try {
            switch (type) {
                // ── Auth ──
                case "auth:login":
                    await this.authManager.login();
                    await this.sendInitialState();
                    break;

                case "auth:logout":
                    await this.authManager.logout();
                    this.postMessage({ type: "auth:status", data: { loggedIn: false } });
                    break;

                // ── Git Operations ──
                case "git:status":
                    const status = await this.gitService.getStatus();
                    this.postMessage({ type: "changes:list", data: status });
                    break;

                case "git:stage":
                    await this.gitService.stageFiles(data.files);
                    const afterStage = await this.gitService.getStatus();
                    this.postMessage({ type: "changes:list", data: afterStage });
                    break;

                case "git:unstage":
                    await this.gitService.unstageFiles(data.files);
                    const afterUnstage = await this.gitService.getStatus();
                    this.postMessage({ type: "changes:list", data: afterUnstage });
                    break;

                case "git:stageAll":
                    await this.gitService.stageAll();
                    const afterStageAll = await this.gitService.getStatus();
                    this.postMessage({ type: "changes:list", data: afterStageAll });
                    break;

                case "git:commit":
                    const commitHash = await this.gitService.commit(data.message);
                    this.postMessage({ type: "commit:success", data: { hash: commitHash } });
                    const afterCommit = await this.gitService.getStatus();
                    this.postMessage({ type: "changes:list", data: afterCommit });
                    const updatedLog = await this.gitService.getLog(20);
                    this.postMessage({ type: "commits:list", data: updatedLog });
                    break;

                case "git:push":
                    this.postMessage({ type: "push:progress", data: { status: "pushing", progress: 50 } });
                    await this.gitService.push(data?.remote, data?.branch);
                    this.postMessage({ type: "push:progress", data: { status: "done", progress: 100 } });
                    this.postMessage({ type: "push:success", data: {} });
                    break;

                case "git:pull":
                    await this.gitService.pull(data?.remote, data?.branch);
                    this.postMessage({ type: "pull:success", data: {} });
                    const afterPull = await this.gitService.getStatus();
                    this.postMessage({ type: "changes:list", data: afterPull });
                    break;

                case "git:diff":
                    const diff = await this.gitService.getDiff(data?.filePath);
                    this.postMessage({ type: "diff:result", data: { diff, filePath: data?.filePath } });
                    break;

                case "git:log":
                    const log = await this.gitService.getLog(data?.maxCount || 50);
                    this.postMessage({ type: "commits:list", data: log });
                    break;

                // ── Branch Operations ──
                case "branch:list":
                    const branches = await this.gitService.getBranches();
                    this.postMessage({ type: "branches:list", data: branches });
                    break;

                case "branch:create":
                    await this.gitService.createBranch(data.name, data.checkout !== false);
                    const afterBranchCreate = await this.gitService.getBranches();
                    this.postMessage({ type: "branches:list", data: afterBranchCreate });
                    break;

                case "branch:checkout":
                    await this.gitService.checkout(data.name);
                    const afterCheckout = await this.gitService.getBranches();
                    this.postMessage({ type: "branches:list", data: afterCheckout });
                    this.postMessage({ type: "branch:current", data: { name: data.name } });
                    break;

                case "branch:delete":
                    await this.gitService.deleteBranch(data.name, data.force);
                    const afterDelete = await this.gitService.getBranches();
                    this.postMessage({ type: "branches:list", data: afterDelete });
                    break;

                case "branch:merge":
                    await this.gitService.merge(data.name);
                    const afterMerge = await this.gitService.getStatus();
                    this.postMessage({ type: "changes:list", data: afterMerge });
                    break;

                // ── GitHub Operations ──
                case "github:repos":
                    const repos = await this.githubService.getRepositories(data?.page, data?.perPage);
                    this.postMessage({ type: "repos:list", data: repos });
                    break;

                case "github:searchRepos":
                    const searchResults = await this.githubService.searchRepositories(data.query);
                    this.postMessage({ type: "repos:search", data: searchResults });
                    break;

                case "github:createRepo":
                    const newRepo = await this.githubService.createRepository(
                        data.name,
                        data.description,
                        data.private
                    );
                    this.postMessage({ type: "repo:created", data: newRepo });
                    vscode.window.showInformationMessage(`GitAxis: Repository "${data.name}" created!`);
                    break;

                case "github:deleteRepo":
                    await this.githubService.deleteRepo(data.owner, data.repo);
                    this.postMessage({ type: "repo:deleted", data: { name: data.repo } });
                    vscode.window.showInformationMessage(`GitAxis: Repository "${data.repo}" deleted.`);
                    break;

                case "github:renameRepo":
                    await this.githubService.renameRepo(data.owner, data.repo, data.newName);
                    this.postMessage({ type: "repo:renamed", data: { oldName: data.repo, newName: data.newName } });
                    break;

                case "github:updateVisibility":
                    await this.githubService.updateRepoVisibility(data.owner, data.repo, data.private);
                    this.postMessage({ type: "repo:visibilityChanged", data: {} });
                    break;

                case "github:clone":
                    const clonePath = await vscode.window.showOpenDialog({
                        canSelectFolders: true,
                        canSelectMany: false,
                        title: "Select folder to clone into",
                    });
                    if (clonePath && clonePath[0]) {
                        const targetDir = vscode.Uri.joinPath(clonePath[0], data.name).fsPath;
                        await this.gitService.clone(data.cloneUrl, targetDir);
                        const openIt = await vscode.window.showInformationMessage(
                            `GitAxis: Cloned "${data.name}" successfully.`,
                            "Open Folder"
                        );
                        if (openIt === "Open Folder") {
                            vscode.commands.executeCommand("vscode.openFolder", vscode.Uri.file(targetDir));
                        }
                    }
                    break;

                // ── PR Operations ──
                case "github:prs":
                    const repoInfo = await this.gitService.getRepoInfo();
                    if (repoInfo) {
                        const prs = await this.githubService.getPullRequests(
                            repoInfo.owner,
                            repoInfo.repo,
                            data?.state || "open"
                        );
                        this.postMessage({ type: "prs:list", data: prs });
                    }
                    break;

                case "github:createPR":
                    const prInfo = await this.gitService.getRepoInfo();
                    if (prInfo) {
                        const pr = await this.githubService.createPullRequest({
                            owner: prInfo.owner,
                            repo: prInfo.repo,
                            ...data,
                        });
                        this.postMessage({ type: "pr:created", data: pr });
                        vscode.window.showInformationMessage(`GitAxis: PR #${pr.number} created!`);
                    }
                    break;

                case "github:mergePR":
                    const mergeInfo = await this.gitService.getRepoInfo();
                    if (mergeInfo) {
                        await this.githubService.mergePullRequest(
                            mergeInfo.owner,
                            mergeInfo.repo,
                            data.number,
                            data.method
                        );
                        this.postMessage({ type: "pr:merged", data: { number: data.number } });
                        vscode.window.showInformationMessage(`GitAxis: PR #${data.number} merged!`);
                    }
                    break;

                // ── AI Operations ──
                case "ai:suggestCommit":
                    const aiDiff = await this.gitService.getDiff();
                    if (!aiDiff) {
                        this.postMessage({
                            type: "ai:commitSuggestion",
                            data: { type: "chore", message: "No changes detected", description: "", warnings: [] },
                        });
                        return;
                    }
                    const suggestion = await this.aiService.suggestCommitMessage(aiDiff);
                    this.postMessage({ type: "ai:commitSuggestion", data: suggestion });
                    break;

                case "ai:suggestPR":
                    const prDiff = await this.gitService.getDiff();
                    const prLog = await this.gitService.getLog(10);
                    const currentBranch = await this.gitService.getCurrentBranch();
                    const prSuggestion = await this.aiService.suggestPRDescription(
                        prDiff,
                        prLog.map((c) => c.message),
                        data?.baseBranch || "main",
                        currentBranch
                    );
                    this.postMessage({ type: "ai:prSuggestion", data: prSuggestion });
                    break;

                case "ai:securityScan":
                    const scanDiff = await this.gitService.getDiff();
                    const warnings = this.aiService.securityScan(scanDiff);
                    this.postMessage({ type: "ai:securityWarnings", data: warnings });
                    break;

                // ── Organizations ──
                case "github:orgs":
                    const orgs = await this.githubService.getOrganizations();
                    this.postMessage({ type: "orgs:list", data: orgs });
                    break;

                case "github:orgRepos":
                    const orgRepos = await this.githubService.getOrgRepos(data.org);
                    this.postMessage({ type: "repos:list", data: orgRepos });
                    break;

                // ── Open Dashboard ──
                case "openDashboard":
                    vscode.commands.executeCommand("gitaxis.openDashboard");
                    break;

                // ── Graph Operations ──
                case "git:graphLog":
                    const graphLog = await this.gitService.getGraphLog(data?.maxCount || 100);
                    this.postMessage({ type: "graph:data", data: graphLog });
                    break;

                // ── Merge Preview ──
                case "git:mergePreview":
                    const preview = await this.gitService.getMergePreview(data.branch);
                    this.postMessage({ type: "merge:preview", data: preview });
                    break;

                case "git:mergeExecute":
                    await this.gitService.merge(data.branch);
                    const afterMergeExec = await this.gitService.getStatus();
                    this.postMessage({ type: "changes:list", data: afterMergeExec });
                    this.postMessage({ type: "merge:success", data: {} });
                    const mergeLog = await this.gitService.getLog(20);
                    this.postMessage({ type: "commits:list", data: mergeLog });
                    break;

                // ── Conflict Operations ──
                case "git:conflicts":
                    const conflicts = await this.gitService.getConflicts();
                    this.postMessage({ type: "conflicts:list", data: conflicts });
                    break;

                case "git:resolveConflict":
                    await this.gitService.resolveConflict(data.file, data.content);
                    this.postMessage({ type: "conflict:resolved", data: { file: data.file } });
                    const afterResolve = await this.gitService.getStatus();
                    this.postMessage({ type: "changes:list", data: afterResolve });
                    break;

                // ── Phase 3: Smart Workflow Assistant ──
                case "ai:workflowSuggestions":
                    const wfContext = await this.gitService.getWorkflowContext();
                    const wfActions = this.aiService.generateWorkflowSuggestions(wfContext);
                    this.postMessage({ type: "workflow:suggestions", data: wfActions });
                    break;

                // ── Phase 3: Team Analytics ──
                case "ai:teamStats":
                    const teamStats = await this.gitService.getTeamStats(data?.maxCount || 500);
                    this.postMessage({ type: "team:stats", data: teamStats });
                    break;

                // ── Phase 3: Deep Security Scan ──
                case "ai:deepSecurityScan":
                    const secDiff = await this.gitService.getDiff();
                    const secFindings = this.aiService.deepSecurityScan(secDiff);
                    this.postMessage({ type: "security:findings", data: secFindings });
                    break;

                // ── Phase 3: Git Strategy Suggestions ──
                case "ai:gitStrategy":
                    const strategyCtx = await this.gitService.getWorkflowContext();
                    const strategies = this.aiService.suggestStrategies({
                        currentBranch: strategyCtx.currentBranch,
                        branches: strategyCtx.branches,
                        totalCommits: strategyCtx.totalCommits,
                        hasRemote: strategyCtx.hasRemote,
                        hasUnpushed: strategyCtx.hasUnpushed,
                        changeCount: strategyCtx.changes.length,
                    });
                    this.postMessage({ type: "strategy:suggestions", data: strategies });
                    break;

                // ── Phase 3: Enhanced AI PR Description ──
                case "ai:generatePR":
                    const aiPRDiff = await this.gitService.getDiff();
                    const aiPRLog = await this.gitService.getLog(15);
                    const aiCurrentBranch = await this.gitService.getCurrentBranch();
                    const aiPRResult = await this.aiService.generateAIPRDescription(
                        aiPRDiff,
                        aiPRLog.map((c) => ({ message: c.message, author: c.author })),
                        data?.baseBranch || "main",
                        aiCurrentBranch
                    );
                    this.postMessage({ type: "ai:prGenerated", data: aiPRResult });
                    break;

                // ── Error ──
                default:
                    console.warn(`[GitAxis] Unknown message type: ${type}`);
            }
        } catch (err: any) {
            const cleanMsg = this.cleanErrorMessage(err.message);
            this.postMessage({
                type: "error",
                data: { message: cleanMsg, action: type },
            });
            vscode.window.showErrorMessage(`GitAxis: ${cleanMsg}`);
        }
    }

    /** Simplify raw Git errors for the UI */
    private cleanErrorMessage(msg: string): string {
        if (!msg) return "An unknown error occurred";

        // Remove "error: " prefix
        let clean = msg.replace(/^error:\s*/i, "");

        // Summarize common Git errors
        if (clean.includes("no tracking information")) {
            return "No upstream branch found. Try 'git push -u origin <branch>'.";
        }
        if (clean.includes("No configured push destination")) {
            return "No remote repository configured. Add a remote with 'git remote add'.";
        }
        if (clean.includes("CONFLICT")) {
            return "Merge conflicts detected. Please resolve them in the Conflicts tab.";
        }
        if (clean.includes("not a git repository")) {
            return "Not a valid Git repository.";
        }
        if (clean.includes("Permission denied") || clean.includes("403")) {
            return "Authentication failed or Permission denied.";
        }

        // Limit length and strip technical jargon
        return clean.split("\n")[0].substring(0, 150) + (clean.length > 150 ? "..." : "");
    }
}

