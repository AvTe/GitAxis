import * as vscode from "vscode";
import { AuthManager } from "../auth/AuthManager";
import { GitService } from "../services/GitService";
import { GitHubService } from "../services/GitHubService";
import { AIService } from "../services/AIService";
import { getWebviewContent } from "../utils/webviewHelper";

export class DashboardPanel {
    public static currentPanel: DashboardPanel | undefined;
    private readonly panel: vscode.WebviewPanel;
    private readonly extensionUri: vscode.Uri;
    private disposables: vscode.Disposable[] = [];

    private constructor(
        panel: vscode.WebviewPanel,
        extensionUri: vscode.Uri,
        _context: vscode.ExtensionContext,
        _authManager: AuthManager,
        _gitService: GitService,
        _githubService: GitHubService,
        _aiService: AIService
    ) {
        this.panel = panel;
        this.extensionUri = extensionUri;
        this.panel.webview.html = getWebviewContent(this.panel.webview, this.extensionUri, "dashboard");
        this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
    }

    public static createOrShow(
        extensionUri: vscode.Uri,
        context: vscode.ExtensionContext,
        authManager: AuthManager,
        gitService: GitService,
        githubService: GitHubService,
        aiService: AIService
    ): void {
        const column = vscode.window.activeTextEditor?.viewColumn;
        if (DashboardPanel.currentPanel) {
            DashboardPanel.currentPanel.panel.reveal(column);
            return;
        }
        const panel = vscode.window.createWebviewPanel("gitaxisDashboard", "GitAxis Dashboard", column || vscode.ViewColumn.One, {
            enableScripts: true,
            retainContextWhenHidden: true,
            localResourceRoots: [
                vscode.Uri.joinPath(extensionUri, "dist"),
                vscode.Uri.joinPath(extensionUri, "webview-ui", "dist"),
            ],
        });
        DashboardPanel.currentPanel = new DashboardPanel(panel, extensionUri, context, authManager, gitService, githubService, aiService);
    }

    private dispose(): void {
        DashboardPanel.currentPanel = undefined;
        this.panel.dispose();
        this.disposables.forEach((d) => d.dispose());
    }
}
