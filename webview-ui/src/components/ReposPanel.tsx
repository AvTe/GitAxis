import { useState } from "react";

interface ReposPanelProps {
    repos: any[];
    onClone: (repo: any) => void;
    onRefresh: () => void;
}

export default function ReposPanel({ repos, onClone, onRefresh }: ReposPanelProps) {
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState<"all" | "public" | "private" | "fork">("all");

    const filtered = repos.filter((r) => {
        const matchSearch = r.name.toLowerCase().includes(search.toLowerCase());
        if (filter === "public") return matchSearch && !r.private;
        if (filter === "private") return matchSearch && r.private;
        if (filter === "fork") return matchSearch && r.fork;
        return matchSearch;
    });

    return (
        <div className="animate-fade-in">
            {/* Search & Filter */}
            <div style={{ marginBottom: 12 }}>
                <input
                    type="text"
                    className="branch-create-input"
                    placeholder="Search repositories..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ marginBottom: 8 }}
                />
                <div style={{ display: "flex", gap: 4 }}>
                    {(["all", "public", "private", "fork"] as const).map((f) => (
                        <button
                            key={f}
                            className={`btn btn-sm ${filter === f ? "btn-primary" : ""}`}
                            onClick={() => setFilter(f)}
                            style={{ flex: 1, textTransform: "capitalize" }}
                        >
                            {f}
                        </button>
                    ))}
                    <button className="btn btn-sm" onClick={onRefresh} title="Refresh">
                        ↻
                    </button>
                </div>
            </div>

            {/* Repo List */}
            <div className="section">
                <div className="section-header">
                    <span className="section-title">Repositories</span>
                    <span className="section-count">{filtered.length}</span>
                </div>

                {filtered.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">📦</div>
                        <div className="empty-title">
                            {repos.length === 0 ? "No repos loaded" : "No matching repos"}
                        </div>
                        {repos.length === 0 && (
                            <button className="btn btn-primary btn-sm" onClick={onRefresh} style={{ marginTop: 8 }}>
                                Load Repositories
                            </button>
                        )}
                    </div>
                ) : (
                    filtered.map((repo, i) => (
                        <div
                            key={repo.id}
                            className="repo-card animate-slide-in"
                            style={{ animationDelay: `${i * 40}ms` }}
                            onClick={() => onClone(repo)}
                        >
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <span className="repo-name">{repo.name}</span>
                                <span className={`repo-visibility ${repo.private ? "private" : "public"}`}>
                                    {repo.private ? "private" : "public"}
                                </span>
                                {repo.fork && (
                                    <span className="repo-visibility" style={{ background: "var(--info-bg)", color: "var(--info)" }}>
                                        fork
                                    </span>
                                )}
                            </div>
                            {repo.description && (
                                <div className="repo-desc">{repo.description}</div>
                            )}
                            <div className="repo-meta">
                                {repo.language && (
                                    <span className="repo-meta-item">
                                        <span style={{ color: "var(--accent-light)" }}>●</span> {repo.language}
                                    </span>
                                )}
                                <span className="repo-meta-item">⭐ {repo.stargazersCount}</span>
                                <span className="repo-meta-item">🍴 {repo.forksCount}</span>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
