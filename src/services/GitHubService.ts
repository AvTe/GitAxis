// ─────────────────────────────────────────────────────────────────────────────
// GitAxis — GitHub Service
// Full GitHub REST + GraphQL integration
// ─────────────────────────────────────────────────────────────────────────────
import { AuthManager } from "../auth/AuthManager";

export interface GitHubRepo {
    id: number;
    name: string;
    fullName: string;
    description: string | null;
    private: boolean;
    fork: boolean;
    language: string | null;
    defaultBranch: string;
    stargazersCount: number;
    forksCount: number;
    openIssuesCount: number;
    updatedAt: string;
    htmlUrl: string;
    cloneUrl: string;
    sshUrl: string;
    owner: {
        login: string;
        avatarUrl: string;
    };
}

export interface GitHubPR {
    id: number;
    number: number;
    title: string;
    body: string | null;
    state: "open" | "closed";
    draft: boolean;
    user: { login: string; avatarUrl: string };
    headRef: string;
    baseRef: string;
    createdAt: string;
    updatedAt: string;
    mergeable: boolean | null;
    labels: { name: string; color: string }[];
    reviewers: { login: string; avatarUrl: string }[];
    htmlUrl: string;
}

export interface GitHubOrg {
    login: string;
    description: string | null;
    avatarUrl: string;
}

export interface CreatePRParams {
    owner: string;
    repo: string;
    title: string;
    body: string;
    head: string;
    base: string;
    draft?: boolean;
    reviewers?: string[];
    labels?: string[];
}

const API_BASE = "https://api.github.com";

export class GitHubService {
    private authManager: AuthManager;

    constructor(authManager: AuthManager) {
        this.authManager = authManager;
    }

    private async request(endpoint: string, options: RequestInit = {}): Promise<any> {
        const token = await this.authManager.getToken();
        if (!token) {
            throw new Error("Not authenticated. Please login first.");
        }

        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/vnd.github.v3+json",
                "Content-Type": "application/json",
                ...options.headers,
            },
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(
                `GitHub API error (${response.status}): ${(error as any).message || response.statusText}`
            );
        }

        if (response.status === 204) {
            return null;
        }

        return response.json();
    }

    // ── Repository Operations ──

    /** List all repositories for the authenticated user */
    async getRepositories(
        page: number = 1,
        perPage: number = 30,
        sort: string = "updated"
    ): Promise<GitHubRepo[]> {
        const data = await this.request(
            `/user/repos?page=${page}&per_page=${perPage}&sort=${sort}&affiliation=owner,collaborator,organization_member`
        );
        return data.map(this.mapRepo);
    }

    /** Search user repositories */
    async searchRepositories(query: string): Promise<GitHubRepo[]> {
        const token = await this.authManager.getToken();
        const user = await this.authManager.getUserInfo();
        if (!user) { return []; }

        const data = await this.request(
            `/search/repositories?q=${encodeURIComponent(query)}+user:${user.login}&per_page=20`
        );
        return (data.items || []).map(this.mapRepo);
    }

    /** Get a specific repo */
    async getRepository(owner: string, repo: string): Promise<GitHubRepo> {
        const data = await this.request(`/repos/${owner}/${repo}`);
        return this.mapRepo(data);
    }

    /** Create a new repository */
    async createRepository(
        name: string,
        description: string,
        isPrivate: boolean
    ): Promise<GitHubRepo> {
        const data = await this.request("/user/repos", {
            method: "POST",
            body: JSON.stringify({
                name,
                description,
                private: isPrivate,
                auto_init: true,
            }),
        });
        return this.mapRepo(data);
    }

    /** Update repo visibility */
    async updateRepoVisibility(
        owner: string,
        repo: string,
        isPrivate: boolean
    ): Promise<void> {
        await this.request(`/repos/${owner}/${repo}`, {
            method: "PATCH",
            body: JSON.stringify({ private: isPrivate }),
        });
    }

    /** Rename repository */
    async renameRepo(owner: string, repo: string, newName: string): Promise<void> {
        await this.request(`/repos/${owner}/${repo}`, {
            method: "PATCH",
            body: JSON.stringify({ name: newName }),
        });
    }

    /** Delete repository */
    async deleteRepo(owner: string, repo: string): Promise<void> {
        await this.request(`/repos/${owner}/${repo}`, {
            method: "DELETE",
        });
    }

    // ── Branch Operations ──

    /** List branches for a repo */
    async getBranches(owner: string, repo: string): Promise<any[]> {
        return this.request(`/repos/${owner}/${repo}/branches?per_page=100`);
    }

    /** Create a branch */
    async createBranch(
        owner: string,
        repo: string,
        branchName: string,
        fromSha: string
    ): Promise<void> {
        await this.request(`/repos/${owner}/${repo}/git/refs`, {
            method: "POST",
            body: JSON.stringify({
                ref: `refs/heads/${branchName}`,
                sha: fromSha,
            }),
        });
    }

    /** Delete a remote branch */
    async deleteBranch(owner: string, repo: string, branchName: string): Promise<void> {
        await this.request(`/repos/${owner}/${repo}/git/refs/heads/${branchName}`, {
            method: "DELETE",
        });
    }

    // ── Pull Request Operations ──

    /** List pull requests */
    async getPullRequests(
        owner: string,
        repo: string,
        state: "open" | "closed" | "all" = "open"
    ): Promise<GitHubPR[]> {
        const data = await this.request(
            `/repos/${owner}/${repo}/pulls?state=${state}&per_page=30`
        );
        return data.map(this.mapPR);
    }

    /** Create a pull request */
    async createPullRequest(params: CreatePRParams): Promise<GitHubPR> {
        const data = await this.request(`/repos/${params.owner}/${params.repo}/pulls`, {
            method: "POST",
            body: JSON.stringify({
                title: params.title,
                body: params.body,
                head: params.head,
                base: params.base,
                draft: params.draft || false,
            }),
        });

        const pr = this.mapPR(data);

        // Add reviewers if specified
        if (params.reviewers && params.reviewers.length > 0) {
            try {
                await this.request(
                    `/repos/${params.owner}/${params.repo}/pulls/${data.number}/requested_reviewers`,
                    {
                        method: "POST",
                        body: JSON.stringify({ reviewers: params.reviewers }),
                    }
                );
            } catch {
                // Reviewer addition failure shouldn't block PR creation
            }
        }

        // Add labels if specified
        if (params.labels && params.labels.length > 0) {
            try {
                await this.request(
                    `/repos/${params.owner}/${params.repo}/issues/${data.number}/labels`,
                    {
                        method: "POST",
                        body: JSON.stringify({ labels: params.labels }),
                    }
                );
            } catch {
                // Label addition failure shouldn't block PR creation
            }
        }

        return pr;
    }

    /** Merge a pull request */
    async mergePullRequest(
        owner: string,
        repo: string,
        prNumber: number,
        mergeMethod: "merge" | "squash" | "rebase" = "merge"
    ): Promise<void> {
        await this.request(`/repos/${owner}/${repo}/pulls/${prNumber}/merge`, {
            method: "PUT",
            body: JSON.stringify({ merge_method: mergeMethod }),
        });
    }

    /** Close a pull request */
    async closePullRequest(owner: string, repo: string, prNumber: number): Promise<void> {
        await this.request(`/repos/${owner}/${repo}/pulls/${prNumber}`, {
            method: "PATCH",
            body: JSON.stringify({ state: "closed" }),
        });
    }

    // ── Organization Operations ──

    /** Get user organizations */
    async getOrganizations(): Promise<GitHubOrg[]> {
        const data = await this.request("/user/orgs");
        return data.map((org: any) => ({
            login: org.login,
            description: org.description,
            avatarUrl: org.avatar_url,
        }));
    }

    /** Get repos for an organization */
    async getOrgRepos(org: string): Promise<GitHubRepo[]> {
        const data = await this.request(`/orgs/${org}/repos?per_page=100&sort=updated`);
        return data.map(this.mapRepo);
    }

    // ── Collaborator Operations ──

    /** List collaborators */
    async getCollaborators(owner: string, repo: string): Promise<any[]> {
        return this.request(`/repos/${owner}/${repo}/collaborators`);
    }

    /** Add collaborator */
    async addCollaborator(
        owner: string,
        repo: string,
        username: string,
        permission: "pull" | "push" | "admin" = "push"
    ): Promise<void> {
        await this.request(`/repos/${owner}/${repo}/collaborators/${username}`, {
            method: "PUT",
            body: JSON.stringify({ permission }),
        });
    }

    // ── Helpers ──

    private mapRepo(data: any): GitHubRepo {
        return {
            id: data.id,
            name: data.name,
            fullName: data.full_name,
            description: data.description,
            private: data.private,
            fork: data.fork,
            language: data.language,
            defaultBranch: data.default_branch,
            stargazersCount: data.stargazers_count,
            forksCount: data.forks_count,
            openIssuesCount: data.open_issues_count,
            updatedAt: data.updated_at,
            htmlUrl: data.html_url,
            cloneUrl: data.clone_url,
            sshUrl: data.ssh_url,
            owner: {
                login: data.owner.login,
                avatarUrl: data.owner.avatar_url,
            },
        };
    }

    private mapPR(data: any): GitHubPR {
        return {
            id: data.id,
            number: data.number,
            title: data.title,
            body: data.body,
            state: data.state,
            draft: data.draft || false,
            user: {
                login: data.user.login,
                avatarUrl: data.user.avatar_url,
            },
            headRef: data.head?.ref || "",
            baseRef: data.base?.ref || "",
            createdAt: data.created_at,
            updatedAt: data.updated_at,
            mergeable: data.mergeable,
            labels: (data.labels || []).map((l: any) => ({
                name: l.name,
                color: l.color,
            })),
            reviewers: (data.requested_reviewers || []).map((r: any) => ({
                login: r.login,
                avatarUrl: r.avatar_url,
            })),
            htmlUrl: data.html_url,
        };
    }
}
