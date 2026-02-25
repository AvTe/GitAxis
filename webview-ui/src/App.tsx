import { useState, useEffect, useCallback } from "react";
import LoginScreen from "./components/LoginScreen";
import StatusBar from "./components/StatusBar";
import NavTabs from "./components/NavTabs";
import ChangesPanel from "./components/ChangesPanel";
import CommitsPanel from "./components/CommitsPanel";
import BranchesPanel from "./components/BranchesPanel";
import ReposPanel from "./components/ReposPanel";
import PRPanel from "./components/PRPanel";
import CommitGraph from "./components/CommitGraph";
import MergePanel from "./components/MergePanel";
import ConflictResolver from "./components/ConflictResolver";
import RepoManagePanel from "./components/RepoManagePanel";
import WorkflowAssistant from "./components/WorkflowAssistant";
import TeamAnalytics from "./components/TeamAnalytics";
import SecurityScanPanel from "./components/SecurityScanPanel";
import Toast from "./components/Toast";
import vscode from "./vscodeApi";

export interface AppState {
    loggedIn: boolean;
    user: any;
    isGitRepo: boolean;
    currentBranch: string;
    changes: any[];
    commits: any[];
    branches: any[];
    repos: any[];
    prs: any[];
    graphCommits: any[];
    mergePreview: any;
    conflicts: any[];
    activeTab: string;
    commitMessage: string;
    pushProgress: number | null;
    toast: { message: string; type: "success" | "error" | "warning" } | null;
}

const initialState: AppState = {
    loggedIn: false,
    user: null,
    isGitRepo: false,
    currentBranch: "",
    changes: [],
    commits: [],
    branches: [],
    repos: [],
    prs: [],
    graphCommits: [],
    mergePreview: null,
    conflicts: [],
    activeTab: "changes",
    commitMessage: "",
    pushProgress: null,
    toast: null,
};

export default function App() {
    const [state, setState] = useState<AppState>(initialState);

    const showToast = useCallback((message: string, type: "success" | "error" | "warning" = "success") => {
        setState((s) => ({ ...s, toast: { message, type } }));
        setTimeout(() => setState((s) => ({ ...s, toast: null })), 3000);
    }, []);

    useEffect(() => {
        const handler = (event: MessageEvent) => {
            const { type, data } = event.data;
            switch (type) {
                case "init":
                    setState((s) => ({ ...s, ...data }));
                    break;
                case "auth:status":
                    setState((s) => ({ ...s, loggedIn: data.loggedIn }));
                    break;
                case "changes:list":
                    setState((s) => ({ ...s, changes: data || [] }));
                    break;
                case "commits:list":
                    setState((s) => ({ ...s, commits: data || [] }));
                    break;
                case "branches:list":
                    setState((s) => ({ ...s, branches: data || [] }));
                    break;
                case "branch:current":
                    setState((s) => ({ ...s, currentBranch: data.name }));
                    break;
                case "repos:list":
                    setState((s) => ({ ...s, repos: data || [] }));
                    break;
                case "prs:list":
                    setState((s) => ({ ...s, prs: data || [] }));
                    break;

                // Phase 2 messages
                case "graph:data":
                    setState((s) => ({ ...s, graphCommits: data || [] }));
                    break;
                case "merge:preview":
                    setState((s) => ({ ...s, mergePreview: data }));
                    break;
                case "merge:success":
                    setState((s) => ({ ...s, mergePreview: null }));
                    showToast("Merge completed successfully! 🔀", "success");
                    break;
                case "conflicts:list":
                    setState((s) => ({ ...s, conflicts: data || [] }));
                    break;
                case "conflict:resolved":
                    showToast(`Resolved: ${data.file}`, "success");
                    break;
                case "repo:renamed":
                    showToast(`Renamed ${data.oldName} → ${data.newName}`, "success");
                    break;
                case "repo:visibilityChanged":
                    showToast("Visibility updated!", "success");
                    break;
                case "repo:deleted":
                    showToast(`Repository "${data.name}" deleted`, "warning");
                    break;

                // Existing messages
                case "ai:commitSuggestion":
                    setState((s) => ({
                        ...s,
                        commitMessage: `${data.type}: ${data.message}`,
                    }));
                    if (data.warnings?.length) {
                        showToast(`⚠ ${data.warnings[0]}`, "warning");
                    }
                    break;
                case "commit:success":
                    setState((s) => ({ ...s, commitMessage: "" }));
                    showToast("Committed successfully!", "success");
                    break;
                case "push:progress":
                    setState((s) => ({ ...s, pushProgress: data.progress }));
                    break;
                case "push:success":
                    setState((s) => ({ ...s, pushProgress: null }));
                    showToast("Pushed successfully! 🚀", "success");
                    break;
                case "pull:success":
                    showToast("Pulled latest changes!", "success");
                    break;
                case "pr:created":
                    showToast(`PR #${data.number} created!`, "success");
                    break;
                case "pr:merged":
                    showToast(`PR #${data.number} merged!`, "success");
                    break;
                case "error":
                    showToast(data.message, "error");
                    break;
            }
        };

        window.addEventListener("message", handler);
        return () => window.removeEventListener("message", handler);
    }, [showToast]);

    const postMessage = useCallback((type: string, data: any = {}) => {
        vscode.postMessage({ type, data });
    }, []);

    const setActiveTab = useCallback((tab: string) => {
        setState((s) => ({ ...s, activeTab: tab }));

        // Auto-load data when switching to specific tabs
        if (tab === "graph") {
            vscode.postMessage({ type: "git:graphLog" });
        }
        if (tab === "conflicts") {
            vscode.postMessage({ type: "git:conflicts" });
        }
        if (tab === "ai") {
            vscode.postMessage({ type: "ai:workflowSuggestions" });
            vscode.postMessage({ type: "ai:gitStrategy" });
        }
        if (tab === "analytics") {
            vscode.postMessage({ type: "ai:teamStats" });
        }
    }, []);

    const setCommitMessage = useCallback((msg: string) => {
        setState((s) => ({ ...s, commitMessage: msg }));
    }, []);

    const tabs = state.isGitRepo
        ? [
            { id: "changes", label: "Changes", count: state.changes.length },
            { id: "ai", label: "AI", count: 0 },
            { id: "graph", label: "Graph", count: 0 },
            { id: "branches", label: "Branches", count: state.branches.length },
            { id: "merge", label: "Merge", count: 0 },
            { id: "conflicts", label: "Conflicts", count: state.conflicts.length },
            { id: "security", label: "Security", count: 0 },
            { id: "analytics", label: "Analytics", count: 0 },
            { id: "repos", label: "Repos", count: state.repos.length },
            { id: "manage", label: "Manage", count: 0 },
            { id: "prs", label: "PRs", count: state.prs.length },
        ]
        : [
            { id: "repos", label: "Repos", count: state.repos.length },
            { id: "manage", label: "Manage", count: 0 },
        ];

    return (
        <div className="gitaxis-app">
            {/* Header */}
            <div className="header">
                <div className="logo">
                    <div className="logo-icon">G</div>
                    <span className="logo-text">GitAxis</span>
                </div>
                <span className="version-badge">v3.0</span>
            </div>

            {/* Content */}
            {!state.loggedIn ? (
                <LoginScreen onLogin={() => postMessage("auth:login")} />
            ) : (
                <>
                    <StatusBar
                        user={state.user}
                        currentBranch={state.currentBranch}
                        isGitRepo={state.isGitRepo}
                    />
                    <NavTabs
                        tabs={tabs}
                        activeTab={state.activeTab}
                        onTabChange={setActiveTab}
                    />
                    <div className="content">
                        {state.activeTab === "changes" && state.isGitRepo && (
                            <ChangesPanel
                                changes={state.changes}
                                commitMessage={state.commitMessage}
                                pushProgress={state.pushProgress}
                                onCommitMessageChange={setCommitMessage}
                                onStageFile={(path) => postMessage("git:stage", { files: [path] })}
                                onUnstageFile={(path) => postMessage("git:unstage", { files: [path] })}
                                onStageAll={() => postMessage("git:stageAll")}
                                onCommit={() => postMessage("git:commit", { message: state.commitMessage })}
                                onPush={() => postMessage("git:push")}
                                onPull={() => postMessage("git:pull")}
                                onAISuggest={() => postMessage("ai:suggestCommit")}
                            />
                        )}
                        {state.activeTab === "graph" && state.isGitRepo && (
                            <CommitGraph
                                commits={state.graphCommits}
                                onRefresh={() => postMessage("git:graphLog")}
                            />
                        )}
                        {state.activeTab === "branches" && state.isGitRepo && (
                            <BranchesPanel
                                branches={state.branches}
                                currentBranch={state.currentBranch}
                                onCreateBranch={(name) => postMessage("branch:create", { name })}
                                onCheckout={(name) => postMessage("branch:checkout", { name })}
                                onDeleteBranch={(name) => postMessage("branch:delete", { name })}
                            />
                        )}
                        {state.activeTab === "merge" && state.isGitRepo && (
                            <MergePanel
                                branches={state.branches}
                                currentBranch={state.currentBranch}
                                mergePreview={state.mergePreview}
                                onPreview={(branch) => postMessage("git:mergePreview", { branch })}
                                onMerge={(branch) => postMessage("git:mergeExecute", { branch })}
                            />
                        )}
                        {state.activeTab === "conflicts" && state.isGitRepo && (
                            <ConflictResolver
                                conflicts={state.conflicts}
                                onResolve={(file, content) => postMessage("git:resolveConflict", { file, content })}
                                onRefresh={() => postMessage("git:conflicts")}
                            />
                        )}
                        {state.activeTab === "repos" && (
                            <ReposPanel
                                repos={state.repos}
                                onClone={(repo) => postMessage("github:clone", repo)}
                                onRefresh={() => postMessage("github:repos")}
                            />
                        )}
                        {state.activeTab === "manage" && (
                            <RepoManagePanel
                                repos={state.repos}
                                onRename={(owner, repo, newName) => postMessage("github:renameRepo", { owner, repo, newName })}
                                onToggleVisibility={(owner, repo, isPrivate) => postMessage("github:updateVisibility", { owner, repo, private: isPrivate })}
                                onDelete={(owner, repo) => postMessage("github:deleteRepo", { owner, repo })}
                                onRefresh={() => postMessage("github:repos")}
                            />
                        )}
                        {state.activeTab === "ai" && state.isGitRepo && (
                            <WorkflowAssistant />
                        )}
                        {state.activeTab === "security" && state.isGitRepo && (
                            <SecurityScanPanel />
                        )}
                        {state.activeTab === "analytics" && state.isGitRepo && (
                            <TeamAnalytics />
                        )}
                        {state.activeTab === "prs" && state.isGitRepo && (
                            <PRPanel
                                prs={state.prs}
                                onRefresh={() => postMessage("github:prs")}
                                onCreatePR={(data) => postMessage("github:createPR", data)}
                                onMergePR={(number, method) => postMessage("github:mergePR", { number, method })}
                            />
                        )}
                    </div>
                </>
            )}

            {/* Toast */}
            {state.toast && (
                <Toast message={state.toast.message} type={state.toast.type} />
            )}
        </div>
    );
}
