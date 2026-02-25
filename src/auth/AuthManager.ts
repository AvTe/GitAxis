// ─────────────────────────────────────────────────────────────────────────────
// GitAxis — Auth Manager
// Handles GitHub OAuth flow & secure token storage
// ─────────────────────────────────────────────────────────────────────────────
import * as vscode from "vscode";

const GITHUB_AUTH_PROVIDER_ID = "github";
const SCOPES = ["user", "repo", "read:org", "write:org"];

export class AuthManager {
    private context: vscode.ExtensionContext;
    private token: string | null = null;
    private userInfo: GitHubUser | null = null;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    /** Trigger GitHub OAuth login via VS Code's built-in auth provider */
    async login(): Promise<string> {
        try {
            const session = await vscode.authentication.getSession(
                GITHUB_AUTH_PROVIDER_ID,
                SCOPES,
                { createIfNone: true }
            );

            this.token = session.accessToken;

            // Store in SecretStorage for persistence
            await this.context.secrets.store("gitaxis.github.token", this.token);

            // Fetch user info
            this.userInfo = await this.fetchUserInfo();

            return this.token;
        } catch (err: any) {
            vscode.window.showErrorMessage(`GitAxis: GitHub login failed — ${err.message}`);
            throw err;
        }
    }

    /** Logout and clear stored credentials */
    async logout(): Promise<void> {
        this.token = null;
        this.userInfo = null;
        await this.context.secrets.delete("gitaxis.github.token");
    }

    /** Check if we have a valid token */
    isAuthenticated(): boolean {
        return this.token !== null;
    }

    /** Get stored token, try to restore from SecretStorage */
    async getToken(): Promise<string | null> {
        if (this.token) {
            return this.token;
        }

        // Try to restore from secrets
        const stored = await this.context.secrets.get("gitaxis.github.token");
        if (stored) {
            this.token = stored;
            return this.token;
        }

        // Try VS Code session
        try {
            const session = await vscode.authentication.getSession(
                GITHUB_AUTH_PROVIDER_ID,
                SCOPES,
                { createIfNone: false }
            );
            if (session) {
                this.token = session.accessToken;
                await this.context.secrets.store("gitaxis.github.token", this.token);
                return this.token;
            }
        } catch {
            // No session available
        }

        return null;
    }

    /** Get current user info */
    async getUserInfo(): Promise<GitHubUser | null> {
        if (this.userInfo) {
            return this.userInfo;
        }
        const token = await this.getToken();
        if (!token) {
            return null;
        }
        this.userInfo = await this.fetchUserInfo();
        return this.userInfo;
    }

    /** Fetch user profile from GitHub API */
    private async fetchUserInfo(): Promise<GitHubUser> {
        const response = await fetch("https://api.github.com/user", {
            headers: {
                Authorization: `Bearer ${this.token}`,
                Accept: "application/vnd.github.v3+json",
            },
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch user info: ${response.statusText}`);
        }

        const data = await response.json() as any;
        return {
            login: data.login,
            name: data.name || data.login,
            avatarUrl: data.avatar_url,
            bio: data.bio,
            company: data.company,
            email: data.email,
            publicRepos: data.public_repos,
            privateRepos: data.total_private_repos || 0,
            followers: data.followers,
            following: data.following,
        };
    }
}

export interface GitHubUser {
    login: string;
    name: string;
    avatarUrl: string;
    bio: string | null;
    company: string | null;
    email: string | null;
    publicRepos: number;
    privateRepos: number;
    followers: number;
    following: number;
}
