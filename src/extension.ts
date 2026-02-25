// ─────────────────────────────────────────────────────────────────────────────
// GitAxis — Extension Entry Point
// ─────────────────────────────────────────────────────────────────────────────
import * as vscode from "vscode";
import { SidebarProvider } from "./providers/SidebarProvider";
import { DashboardPanel } from "./panels/DashboardPanel";
import { GitService } from "./services/GitService";
import { GitHubService } from "./services/GitHubService";
import { AIService } from "./services/AIService";
import { AuthManager } from "./auth/AuthManager";
import { SmartMonitor } from "./services/SmartMonitor";

let gitService: GitService;
let githubService: GitHubService;
let aiService: AIService;
let authManager: AuthManager;
let smartMonitor: SmartMonitor;

export function activate(context: vscode.ExtensionContext) {
    console.log("[GitAxis] Extension activating...");

    // ── Initialize Core Services ──
    authManager = new AuthManager(context);
    gitService = new GitService();
    githubService = new GitHubService(authManager);
    aiService = new AIService();
    smartMonitor = new SmartMonitor(context, gitService);

    // ── Sidebar Webview Provider ──
    const sidebarProvider = new SidebarProvider(
        context.extensionUri,
        context,
        authManager,
        gitService,
        githubService,
        aiService
    );

    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            "gitaxis.sidebarView",
            sidebarProvider,
            { webviewOptions: { retainContextWhenHidden: true } }
        )
    );

    // ── Register Commands ──
    context.subscriptions.push(
        vscode.commands.registerCommand("gitaxis.openDashboard", () => {
            DashboardPanel.createOrShow(
                context.extensionUri,
                context,
                authManager,
                gitService,
                githubService,
                aiService
            );
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("gitaxis.login", async () => {
            await authManager.login();
            sidebarProvider.postMessage({ type: "auth:status", data: { loggedIn: true } });
            vscode.window.showInformationMessage("GitAxis: Successfully logged in to GitHub!");
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("gitaxis.logout", async () => {
            await authManager.logout();
            sidebarProvider.postMessage({ type: "auth:status", data: { loggedIn: false } });
            vscode.window.showInformationMessage("GitAxis: Logged out.");
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("gitaxis.refreshRepos", async () => {
            if (!authManager.isAuthenticated()) {
                vscode.window.showWarningMessage("GitAxis: Please login first.");
                return;
            }
            const repos = await githubService.getRepositories();
            sidebarProvider.postMessage({ type: "repos:list", data: repos });
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("gitaxis.aiCommit", async () => {
            const diff = await gitService.getDiff();
            if (!diff) {
                vscode.window.showInformationMessage("GitAxis: No changes detected.");
                return;
            }
            const suggestion = await aiService.suggestCommitMessage(diff);
            sidebarProvider.postMessage({ type: "ai:commitSuggestion", data: suggestion });
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("gitaxis.smartPush", async () => {
            sidebarProvider.postMessage({ type: "push:start", data: {} });
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("gitaxis.createPR", async () => {
            sidebarProvider.postMessage({ type: "pr:create", data: {} });
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand("gitaxis.viewBranches", async () => {
            sidebarProvider.postMessage({ type: "branches:show", data: {} });
        })
    );

    // ── Start Smart Monitor ──
    smartMonitor.start();

    // ── Dynamic UI Refresh Listeners ──
    const refreshUI = () => sidebarProvider.refresh();
    context.subscriptions.push(
        vscode.workspace.onDidChangeWorkspaceFolders(refreshUI),
        vscode.window.onDidChangeActiveTextEditor(refreshUI),
        vscode.workspace.onDidSaveTextDocument(refreshUI)
    );

    console.log("[GitAxis] Extension activated successfully.");
}

export function deactivate() {
    smartMonitor?.stop();
    console.log("[GitAxis] Extension deactivated.");
}
