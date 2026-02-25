// ─────────────────────────────────────────────────────────────────────────────
// GitAxis — Git Service
// Local Git operations powered by simple-git
// ─────────────────────────────────────────────────────────────────────────────
import * as vscode from "vscode";
import simpleGit, { SimpleGit, StatusResult, LogResult, BranchSummary } from "simple-git";
import * as path from "path";

export interface FileChange {
    path: string;
    status: "modified" | "added" | "deleted" | "renamed" | "untracked";
    staged: boolean;
    isSensitive: boolean;
}

export interface CommitInfo {
    hash: string;
    date: string;
    message: string;
    author: string;
    email: string;
    refs: string;
}

export interface GraphCommit {
    hash: string;
    abbreviatedHash: string;
    date: string;
    message: string;
    author: string;
    email: string;
    refs: string;
    parents: string[];
    branches: string[];
    isHead: boolean;
    lane: number;
}

export interface MergePreview {
    canMerge: boolean;
    hasConflicts: boolean;
    conflictFiles: string[];
    commitsBehind: number;
    commitsAhead: number;
    filesToChange: string[];
}

export interface ConflictInfo {
    file: string;
    oursContent: string;
    theirsContent: string;
    baseContent: string;
}

export interface BranchInfo {
    name: string;
    current: boolean;
    commit: string;
    label: string;
}

const SENSITIVE_PATTERNS = [
    /\.env$/i,
    /\.env\..+$/i,
    /secrets?\./i,
    /credentials/i,
    /\.pem$/i,
    /\.key$/i,
    /\.p12$/i,
    /\.pfx$/i,
    /id_rsa/i,
    /id_ed25519/i,
    /\.secret/i,
    /password/i,
    /token/i,
    /apikey/i,
];

export class GitService {
    private getGit(): SimpleGit | null {
        const workspaceRoot = this.getWorkspaceRoot();
        if (!workspaceRoot) {
            return null;
        }
        return simpleGit(workspaceRoot);
    }

    private getWorkspaceRoot(): string | null {
        const folders = vscode.workspace.workspaceFolders;
        if (!folders || folders.length === 0) {
            return null;
        }
        return folders[0].uri.fsPath;
    }

    /** Check if current workspace is a git repo */
    async isGitRepo(): Promise<boolean> {
        const git = this.getGit();
        if (!git) { return false; }
        try {
            await git.status();
            return true;
        } catch {
            return false;
        }
    }

    /** Get current status with file changes */
    async getStatus(): Promise<FileChange[]> {
        const git = this.getGit();
        if (!git) { return []; }

        const status: StatusResult = await git.status();
        const changes: FileChange[] = [];

        // Staged files
        for (const f of status.staged) {
            changes.push({
                path: f,
                status: "modified",
                staged: true,
                isSensitive: this.isSensitiveFile(f),
            });
        }

        // Modified (unstaged)
        for (const f of status.modified) {
            if (!status.staged.includes(f)) {
                changes.push({
                    path: f,
                    status: "modified",
                    staged: false,
                    isSensitive: this.isSensitiveFile(f),
                });
            }
        }

        // Added / new
        for (const f of status.created) {
            changes.push({
                path: f,
                status: "added",
                staged: status.staged.includes(f),
                isSensitive: this.isSensitiveFile(f),
            });
        }

        // Deleted
        for (const f of status.deleted) {
            changes.push({
                path: f,
                status: "deleted",
                staged: status.staged.includes(f),
                isSensitive: this.isSensitiveFile(f),
            });
        }

        // Untracked
        for (const f of status.not_added) {
            changes.push({
                path: f,
                status: "untracked",
                staged: false,
                isSensitive: this.isSensitiveFile(f),
            });
        }

        // Renamed
        for (const f of status.renamed) {
            changes.push({
                path: f.to,
                status: "renamed",
                staged: true,
                isSensitive: this.isSensitiveFile(f.to),
            });
        }

        return changes;
    }

    /** Get diff of all changes or specific file */
    async getDiff(filePath?: string): Promise<string> {
        const git = this.getGit();
        if (!git) { return ""; }

        try {
            if (filePath) {
                const staged = await git.diff(["--cached", "--", filePath]);
                const unstaged = await git.diff(["--", filePath]);
                return staged || unstaged || "";
            }
            const staged = await git.diff(["--cached"]);
            const unstaged = await git.diff();
            return `${staged}\n${unstaged}`.trim();
        } catch {
            return "";
        }
    }

    /** Stage specific files */
    async stageFiles(files: string[]): Promise<void> {
        const git = this.getGit();
        if (!git) { return; }
        await git.add(files);
    }

    /** Unstage specific files */
    async unstageFiles(files: string[]): Promise<void> {
        const git = this.getGit();
        if (!git) { return; }
        await git.reset(["HEAD", "--", ...files]);
    }

    /** Stage all files */
    async stageAll(): Promise<void> {
        const git = this.getGit();
        if (!git) { return; }
        await git.add(".");
    }

    /** Commit with message */
    async commit(message: string): Promise<string> {
        const git = this.getGit();
        if (!git) { throw new Error("Not a Git repository"); }
        const result = await git.commit(message);
        return result.commit;
    }

    /** Push to remote */
    async push(remote: string = "origin", branch?: string): Promise<void> {
        const git = this.getGit();
        if (!git) { throw new Error("Not a Git repository"); }

        if (branch) {
            await git.push(remote, branch);
        } else {
            await git.push();
        }
    }

    /** Pull from remote */
    async pull(remote: string = "origin", branch?: string): Promise<void> {
        const git = this.getGit();
        if (!git) { throw new Error("Not a Git repository"); }

        if (branch) {
            await git.pull(remote, branch);
        } else {
            await git.pull();
        }
    }

    /** Get commit log */
    async getLog(maxCount: number = 50): Promise<CommitInfo[]> {
        const git = this.getGit();
        if (!git) { return []; }

        try {
            const log: LogResult = await git.log({ maxCount });
            return log.all.map((entry) => ({
                hash: entry.hash,
                date: entry.date,
                message: entry.message,
                author: entry.author_name,
                email: entry.author_email,
                refs: entry.refs,
            }));
        } catch {
            return [];
        }
    }

    /** Get all branches */
    async getBranches(): Promise<BranchInfo[]> {
        const git = this.getGit();
        if (!git) { return []; }

        try {
            const summary: BranchSummary = await git.branch();
            return Object.values(summary.branches).map((b) => ({
                name: b.name,
                current: b.current,
                commit: b.commit,
                label: b.label,
            }));
        } catch {
            return [];
        }
    }

    /** Get current branch name */
    async getCurrentBranch(): Promise<string> {
        const git = this.getGit();
        if (!git) { return ""; }

        try {
            const summary = await git.branch();
            return summary.current;
        } catch {
            return "";
        }
    }

    /** Create a new branch */
    async createBranch(name: string, checkout: boolean = true): Promise<void> {
        const git = this.getGit();
        if (!git) { return; }

        if (checkout) {
            await git.checkoutLocalBranch(name);
        } else {
            await git.branch([name]);
        }
    }

    /** Switch to a branch */
    async checkout(branch: string): Promise<void> {
        const git = this.getGit();
        if (!git) { return; }
        await git.checkout(branch);
    }

    /** Delete a branch */
    async deleteBranch(name: string, force: boolean = false): Promise<void> {
        const git = this.getGit();
        if (!git) { return; }
        await git.deleteLocalBranch(name, force);
    }

    /** Merge branch into current */
    async merge(branch: string): Promise<void> {
        const git = this.getGit();
        if (!git) { return; }
        await git.merge([branch]);
    }

    /** Get remote URL */
    async getRemoteUrl(): Promise<string> {
        const git = this.getGit();
        if (!git) { return ""; }

        try {
            const remotes = await git.getRemotes(true);
            const origin = remotes.find((r) => r.name === "origin");
            return origin?.refs?.push || origin?.refs?.fetch || "";
        } catch {
            return "";
        }
    }

    /** Extract owner/repo from remote URL */
    async getRepoInfo(): Promise<{ owner: string; repo: string } | null> {
        const url = await this.getRemoteUrl();
        if (!url) { return null; }

        // Handle SSH and HTTPS URLs
        const match = url.match(/github\.com[:/]([^/]+)\/([^/.]+)/);
        if (match) {
            return { owner: match[1], repo: match[2] };
        }
        return null;
    }

    /** Check if file is sensitive */
    private isSensitiveFile(filePath: string): boolean {
        const fileName = path.basename(filePath).toLowerCase();
        return SENSITIVE_PATTERNS.some((pattern) => pattern.test(fileName));
    }

    /** Clone repository */
    async clone(url: string, targetDir: string): Promise<void> {
        const git = simpleGit();
        await git.clone(url, targetDir);
    }

    /** Get commit graph data with parent hashes for visualization */
    async getGraphLog(maxCount: number = 100): Promise<GraphCommit[]> {
        const git = this.getGit();
        if (!git) { return []; }

        try {
            // Custom format: hash|abbreviated|parents|date|author|email|refs|message
            const separator = "<<|>>";
            const format = ["%H", "%h", "%P", "%aI", "%an", "%ae", "%D", "%s"].join(separator);
            const result = await git.raw([
                "log",
                "--all",
                `--max-count=${maxCount}`,
                `--format=${format}`,
                "--topo-order",
            ]);

            if (!result.trim()) { return []; }

            const currentBranch = await this.getCurrentBranch();
            const lines = result.trim().split("\n");
            const branchMap = new Map<string, string[]>();
            const commits: GraphCommit[] = [];

            // First pass: parse commits
            for (const line of lines) {
                const parts = line.split(separator);
                if (parts.length < 8) { continue; }

                const [hash, abbreviatedHash, parentsStr, date, author, email, refsStr, message] = parts;
                const parents = parentsStr ? parentsStr.split(" ").filter(Boolean) : [];
                const refs = refsStr ? refsStr.trim() : "";

                // Extract branch names from refs
                const branches: string[] = [];
                if (refs) {
                    const refParts = refs.split(",").map((r) => r.trim());
                    for (const ref of refParts) {
                        const cleaned = ref
                            .replace("HEAD -> ", "")
                            .replace("origin/", "")
                            .trim();
                        if (cleaned && !cleaned.startsWith("tag:")) {
                            branches.push(cleaned);
                        }
                    }
                }

                const isHead = refs.includes("HEAD");

                commits.push({
                    hash,
                    abbreviatedHash,
                    date,
                    message,
                    author,
                    email,
                    refs,
                    parents,
                    branches,
                    isHead,
                    lane: 0, // Will be assigned below
                });
            }

            // Second pass: assign lanes for graph layout
            this.assignLanes(commits);

            return commits;
        } catch {
            return [];
        }
    }

    /** Assign visual lanes to commits for the graph */
    private assignLanes(commits: GraphCommit[]): void {
        const activeLanes: (string | null)[] = [];

        const findOrCreateLane = (hash: string): number => {
            let idx = activeLanes.indexOf(hash);
            if (idx === -1) {
                idx = activeLanes.indexOf(null);
                if (idx === -1) {
                    idx = activeLanes.length;
                    activeLanes.push(hash);
                } else {
                    activeLanes[idx] = hash;
                }
            }
            return idx;
        };

        for (const commit of commits) {
            // Find lane for this commit
            const lane = findOrCreateLane(commit.hash);
            commit.lane = lane;

            // Close this lane
            activeLanes[lane] = null;

            // Open lanes for parents
            for (let i = 0; i < commit.parents.length; i++) {
                findOrCreateLane(commit.parents[i]);
            }

            // Trim trailing nulls
            while (activeLanes.length > 0 && activeLanes[activeLanes.length - 1] === null) {
                activeLanes.pop();
            }
        }
    }

    /** Preview what a merge would look like without actually merging */
    async getMergePreview(targetBranch: string): Promise<MergePreview> {
        const git = this.getGit();
        if (!git) {
            return { canMerge: false, hasConflicts: false, conflictFiles: [], commitsBehind: 0, commitsAhead: 0, filesToChange: [] };
        }

        try {
            const currentBranch = await this.getCurrentBranch();

            // Get commits ahead/behind
            let commitsAhead = 0;
            let commitsBehind = 0;
            try {
                const aheadResult = await git.raw(["rev-list", "--count", `${targetBranch}..${currentBranch}`]);
                commitsAhead = parseInt(aheadResult.trim(), 10) || 0;
                const behindResult = await git.raw(["rev-list", "--count", `${currentBranch}..${targetBranch}`]);
                commitsBehind = parseInt(behindResult.trim(), 10) || 0;
            } catch { /* ignore */ }

            // Get files that would change
            let filesToChange: string[] = [];
            try {
                const diffResult = await git.raw(["diff", "--name-only", `${currentBranch}...${targetBranch}`]);
                filesToChange = diffResult.trim().split("\n").filter(Boolean);
            } catch { /* ignore */ }

            // Try a dry-run merge to detect conflicts
            let hasConflicts = false;
            let conflictFiles: string[] = [];
            try {
                // Use merge-tree for a safe dry-run (no working directory changes)
                const mergeBase = await git.raw(["merge-base", currentBranch, targetBranch]);
                const mergeTreeResult = await git.raw(["merge-tree", mergeBase.trim(), currentBranch, targetBranch]);

                // Check for conflict markers
                if (mergeTreeResult.includes("<<<<<<<") || mergeTreeResult.includes("changed in both")) {
                    hasConflicts = true;
                    // Extract conflicting files
                    const conflictMatches = mergeTreeResult.matchAll(/CONFLICT \(.*?\): Merge conflict in (.+)/g);
                    for (const match of conflictMatches) {
                        conflictFiles.push(match[1]);
                    }
                    // Also check for +<< patterns
                    if (conflictFiles.length === 0) {
                        const fileMatches = mergeTreeResult.matchAll(/our\s+\d+\s+\w+\s+(.+)/g);
                        for (const match of fileMatches) {
                            if (!conflictFiles.includes(match[1])) {
                                conflictFiles.push(match[1]);
                            }
                        }
                    }
                }
            } catch {
                // merge-tree failed, try --no-commit as fallback
                try {
                    await git.raw(["merge", "--no-commit", "--no-ff", targetBranch]);
                    await git.raw(["merge", "--abort"]);
                } catch (mergeErr: any) {
                    if (mergeErr.message?.includes("CONFLICT") || mergeErr.message?.includes("conflict")) {
                        hasConflicts = true;
                        try {
                            await git.raw(["merge", "--abort"]);
                        } catch { /* already aborted */ }
                    }
                }
            }

            return {
                canMerge: !hasConflicts,
                hasConflicts,
                conflictFiles,
                commitsBehind,
                commitsAhead,
                filesToChange,
            };
        } catch {
            return { canMerge: false, hasConflicts: false, conflictFiles: [], commitsBehind: 0, commitsAhead: 0, filesToChange: [] };
        }
    }

    /** Get conflict details after a failed merge */
    async getConflicts(): Promise<ConflictInfo[]> {
        const git = this.getGit();
        if (!git) { return []; }

        try {
            const status = await git.status();
            const conflicted = status.conflicted;
            const conflicts: ConflictInfo[] = [];

            for (const file of conflicted) {
                try {
                    const workspaceRoot = this.getWorkspaceRoot();
                    if (!workspaceRoot) { continue; }
                    const fs = await import("fs");
                    const filePath = path.join(workspaceRoot, file);
                    const content = fs.readFileSync(filePath, "utf-8");

                    // Parse conflict markers
                    let oursContent = "";
                    let theirsContent = "";
                    let baseContent = "";

                    const sections = content.split(/^(<{7}|={7}|\|{7}|>{7}).*$/m);
                    let inOurs = false;
                    let inBase = false;
                    let inTheirs = false;

                    for (const section of sections) {
                        if (section.startsWith("<<<<<<<")) {
                            inOurs = true; inBase = false; inTheirs = false;
                        } else if (section.startsWith("|||||||")) {
                            inOurs = false; inBase = true; inTheirs = false;
                        } else if (section.startsWith("=======")) {
                            inOurs = false; inBase = false; inTheirs = true;
                        } else if (section.startsWith(">>>>>>>")) {
                            inOurs = false; inBase = false; inTheirs = false;
                        } else {
                            if (inOurs) { oursContent += section; }
                            else if (inBase) { baseContent += section; }
                            else if (inTheirs) { theirsContent += section; }
                        }
                    }

                    conflicts.push({ file, oursContent, theirsContent, baseContent });
                } catch { /* skip unreadable files */ }
            }

            return conflicts;
        } catch {
            return [];
        }
    }

    /** Resolve a conflict by writing the resolved content */
    async resolveConflict(filePath: string, resolvedContent: string): Promise<void> {
        const workspaceRoot = this.getWorkspaceRoot();
        if (!workspaceRoot) { return; }

        const fs = await import("fs");
        const fullPath = path.join(workspaceRoot, filePath);
        fs.writeFileSync(fullPath, resolvedContent, "utf-8");

        // Stage the resolved file
        await this.stageFiles([filePath]);
    }

    // ═════════════════════════════════════════════════════════════════
    // Phase 3: Team Analytics
    // ═════════════════════════════════════════════════════════════════

    /** Get detailed team contribution statistics */
    async getTeamStats(maxCount: number = 500): Promise<any> {
        const git = this.getGit();
        if (!git) { return null; }

        try {
            // Get raw log data
            const logResult = await git.raw([
                "log", `--max-count=${maxCount}`, "--all",
                "--format=%H|%aN|%aE|%aI|%s",
                "--numstat"
            ]);

            const lines = logResult.split("\n").filter(Boolean);
            const authorMap = new Map<string, { name: string; email: string; commits: number; firstCommit: string; latestCommit: string }>();
            const dayMap: Record<string, number> = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
            const hourCounts = new Array(24).fill(0);
            const fileChangeMap = new Map<string, number>();
            let totalCommits = 0;
            let totalAdditions = 0;
            let totalDeletions = 0;
            let firstDate = "";
            let lastDate = "";

            for (const line of lines) {
                // Commit line
                if (line.includes("|") && !line.startsWith("\t") && line.length > 35) {
                    const parts = line.split("|");
                    if (parts.length >= 5) {
                        const name = parts[1];
                        const email = parts[2];
                        const dateStr = parts[3];
                        totalCommits++;

                        // Author stats
                        const key = email;
                        if (!authorMap.has(key)) {
                            authorMap.set(key, { name, email, commits: 0, firstCommit: dateStr, latestCommit: dateStr });
                        }
                        const author = authorMap.get(key)!;
                        author.commits++;
                        author.latestCommit = totalCommits === 1 ? dateStr : author.latestCommit;
                        author.firstCommit = dateStr;

                        // Day of week
                        try {
                            const d = new Date(dateStr);
                            const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
                            const dayName = days[d.getDay()];
                            if (dayName) { dayMap[dayName]++; }
                            hourCounts[d.getHours()]++;

                            if (!firstDate || d < new Date(firstDate)) firstDate = dateStr;
                            if (!lastDate || d > new Date(lastDate)) lastDate = dateStr;
                        } catch { /* ignore date parse errors */ }
                    }
                } else if (line.startsWith("\t") || /^\d/.test(line)) {
                    // Numstat line: additions deletions file
                    const numstatMatch = line.match(/^(\d+|-)\t(\d+|-)\t(.+)/);
                    if (numstatMatch) {
                        const add = numstatMatch[1] === "-" ? 0 : parseInt(numstatMatch[1], 10);
                        const del = numstatMatch[2] === "-" ? 0 : parseInt(numstatMatch[2], 10);
                        const file = numstatMatch[3];
                        totalAdditions += add;
                        totalDeletions += del;
                        fileChangeMap.set(file, (fileChangeMap.get(file) || 0) + add + del);
                    }
                }
            }

            // Calculate averages
            let avgCommitsPerDay = 0;
            if (firstDate && lastDate) {
                const daysDiff = Math.max(1, Math.ceil((new Date(lastDate).getTime() - new Date(firstDate).getTime()) / (1000 * 60 * 60 * 24)));
                avgCommitsPerDay = Math.round((totalCommits / daysDiff) * 10) / 10;
            }

            // Sort authors by commits
            const authors = Array.from(authorMap.values())
                .map((a) => ({
                    ...a,
                    percentage: Math.round((a.commits / totalCommits) * 100),
                }))
                .sort((a, b) => b.commits - a.commits);

            // Top files
            const topFiles = Array.from(fileChangeMap.entries())
                .map(([file, changes]) => ({ file, changes }))
                .sort((a, b) => b.changes - a.changes)
                .slice(0, 10);

            // Commits by day
            const commitsByDay = Object.entries(dayMap).map(([day, count]) => ({ day, count }));

            return {
                totalCommits,
                authors,
                commitsByDay,
                commitsByHour: hourCounts,
                avgCommitsPerDay,
                topFiles,
                codeChurn: { additions: totalAdditions, deletions: totalDeletions },
            };
        } catch (err) {
            console.error("[GitAxis] getTeamStats error:", err);
            return null;
        }
    }

    // ═════════════════════════════════════════════════════════════════
    // Phase 3: Workflow Context
    // ═════════════════════════════════════════════════════════════════

    /** Get full workflow context for smart assistant */
    async getWorkflowContext(): Promise<any> {
        const git = this.getGit();
        if (!git) {
            return {
                isGitRepo: false,
                currentBranch: "",
                changes: [],
                branches: [],
                hasUpstream: false,
                lastCommitAge: 0,
                stagedCount: 0,
                unstagedCount: 0,
                untrackedCount: 0,
                conflictCount: 0,
                hasRemote: false,
                hasUnpushed: false,
                totalCommits: 0,
            };
        }

        try {
            const status = await git.status();
            const branches = await this.getBranches();
            let hasUpstream = false;
            let hasUnpushed = false;
            let totalCommits = 0;
            let lastCommitAge = 0;

            try {
                await git.raw(["rev-parse", "--abbrev-ref", "@{upstream}"]);
                hasUpstream = true;
            } catch { /* no upstream */ }

            try {
                const unpushed = await git.raw(["log", "@{upstream}..HEAD", "--oneline"]);
                hasUnpushed = unpushed.trim().length > 0;
            } catch { /* ignore */ }

            try {
                const countResult = await git.raw(["rev-list", "--count", "HEAD"]);
                totalCommits = parseInt(countResult.trim(), 10) || 0;
            } catch { /* ignore */ }

            try {
                const lastCommitDate = await git.raw(["log", "-1", "--format=%aI"]);
                const d = new Date(lastCommitDate.trim());
                lastCommitAge = Math.floor((Date.now() - d.getTime()) / (1000 * 60));
            } catch { /* ignore */ }

            const hasRemote = (await git.getRemotes()).length > 0;

            return {
                isGitRepo: true,
                currentBranch: status.current || "",
                changes: [...status.modified, ...status.created, ...status.deleted],
                branches,
                hasUpstream,
                lastCommitAge,
                stagedCount: status.staged.length,
                unstagedCount: status.modified.length + status.deleted.length,
                untrackedCount: status.not_added.length,
                conflictCount: status.conflicted.length,
                hasRemote,
                hasUnpushed,
                totalCommits,
            };
        } catch (err) {
            console.error("[GitAxis] getWorkflowContext error:", err);
            return { isGitRepo: false };
        }
    }
}

