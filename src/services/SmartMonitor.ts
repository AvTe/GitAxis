// ─────────────────────────────────────────────────────────────────────────────
// GitAxis — Smart Monitor
// Tracks editing patterns and provides intelligent workflow suggestions
// ─────────────────────────────────────────────────────────────────────────────
import * as vscode from "vscode";
import { GitService } from "./GitService";

export class SmartMonitor {
    private context: vscode.ExtensionContext;
    private gitService: GitService;
    private disposables: vscode.Disposable[] = [];
    private editedFiles: Map<string, Date> = new Map();
    private lastCommitTime: Date = new Date();
    private reminderTimer: NodeJS.Timeout | null = null;
    private isActive: boolean = false;

    constructor(context: vscode.ExtensionContext, gitService: GitService) {
        this.context = context;
        this.gitService = gitService;
    }

    start(): void {
        if (this.isActive) { return; }
        this.isActive = true;

        // Track file saves
        this.disposables.push(
            vscode.workspace.onDidSaveTextDocument((doc) => {
                this.onFileSaved(doc);
            })
        );

        // Track file changes
        this.disposables.push(
            vscode.workspace.onDidChangeTextDocument((e) => {
                if (e.contentChanges.length > 0) {
                    this.editedFiles.set(e.document.uri.fsPath, new Date());
                }
            })
        );

        // Start commit reminder check
        this.startReminderCheck();
    }

    stop(): void {
        this.isActive = false;
        this.disposables.forEach((d) => d.dispose());
        this.disposables = [];
        if (this.reminderTimer) {
            clearInterval(this.reminderTimer);
            this.reminderTimer = null;
        }
    }

    private onFileSaved(doc: vscode.TextDocument): void {
        const filePath = doc.uri.fsPath;
        this.editedFiles.set(filePath, new Date());

        // Check if we have enough related files to suggest staging
        this.checkRelatedFiles();
    }

    private async checkRelatedFiles(): Promise<void> {
        const recentEdits = Array.from(this.editedFiles.entries())
            .filter(([, time]) => {
                const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
                return time > fiveMinAgo;
            })
            .map(([path]) => path);

        if (recentEdits.length >= 3) {
            const config = vscode.workspace.getConfiguration("gitaxis.commitReminder");
            const enabled = config.get<boolean>("enabled", true);

            if (enabled) {
                const answer = await vscode.window.showInformationMessage(
                    `GitAxis: You've modified ${recentEdits.length} files recently. Want to stage them?`,
                    "Stage All",
                    "View Changes",
                    "Dismiss"
                );

                if (answer === "Stage All") {
                    await this.gitService.stageAll();
                    vscode.window.showInformationMessage("GitAxis: All files staged.");
                } else if (answer === "View Changes") {
                    vscode.commands.executeCommand("gitaxis.openDashboard");
                }

                // Clear tracked edits after prompting
                this.editedFiles.clear();
            }
        }
    }

    private startReminderCheck(): void {
        const config = vscode.workspace.getConfiguration("gitaxis.commitReminder");
        const intervalMinutes = config.get<number>("intervalMinutes", 120);
        const enabled = config.get<boolean>("enabled", true);

        if (!enabled) { return; }

        this.reminderTimer = setInterval(
            async () => {
                const hasChanges = (await this.gitService.getStatus()).length > 0;
                if (hasChanges) {
                    const timeSinceCommit = Date.now() - this.lastCommitTime.getTime();
                    const minutesSinceCommit = timeSinceCommit / (1000 * 60);

                    if (minutesSinceCommit >= intervalMinutes) {
                        vscode.window.showInformationMessage(
                            `GitAxis: You haven't committed in ${Math.floor(minutesSinceCommit)} minutes. You have uncommitted changes.`,
                            "Open GitAxis",
                            "Dismiss"
                        ).then((answer) => {
                            if (answer === "Open GitAxis") {
                                vscode.commands.executeCommand("gitaxis.openDashboard");
                            }
                        });
                    }
                }
            },
            30 * 60 * 1000 // Check every 30 minutes
        );
    }

    /** Call this when a commit is made to reset the timer */
    notifyCommit(): void {
        this.lastCommitTime = new Date();
        this.editedFiles.clear();
    }
}
