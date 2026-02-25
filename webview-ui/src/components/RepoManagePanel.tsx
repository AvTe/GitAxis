import { useState } from "react";

interface RepoManagePanelProps {
    repos: any[];
    onRename: (owner: string, repo: string, newName: string) => void;
    onToggleVisibility: (owner: string, repo: string, isPrivate: boolean) => void;
    onDelete: (owner: string, repo: string) => void;
    onRefresh: () => void;
}

export default function RepoManagePanel({
    repos, onRename, onToggleVisibility, onDelete, onRefresh,
}: RepoManagePanelProps) {
    const [search, setSearch] = useState("");
    const [selectedRepo, setSelectedRepo] = useState<any | null>(null);
    const [newName, setNewName] = useState("");
    const [confirmDelete, setConfirmDelete] = useState("");

    const filtered = repos.filter((r) =>
        r.name.toLowerCase().includes(search.toLowerCase())
    );

    const handleRename = () => {
        if (selectedRepo && newName.trim() && newName !== selectedRepo.name) {
            onRename(selectedRepo.owner?.login || selectedRepo.owner, selectedRepo.name, newName.trim());
            setNewName("");
        }
    };

    return (
        <div className="animate-fade-in">
            <div className="section-header" style={{ marginBottom: 8 }}>
                <span className="section-title">Manage Repos</span>
                <button className="btn btn-sm" onClick={onRefresh} style={{ padding: "2px 8px" }}>↻</button>
            </div>

            <input
                type="text"
                className="branch-create-input"
                placeholder="Search repos to manage..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ marginBottom: 10 }}
            />

            {/* Repo list */}
            <div style={{ maxHeight: selectedRepo ? 150 : 400, overflow: "auto", marginBottom: 10 }}>
                {filtered.map((repo, i) => (
                    <div
                        key={repo.id || repo.name}
                        className="file-item animate-slide-in"
                        style={{
                            animationDelay: `${i * 20}ms`,
                            background: selectedRepo?.name === repo.name ? "rgba(167, 139, 250, 0.1)" : undefined,
                            borderLeft: selectedRepo?.name === repo.name ? "2px solid var(--accent)" : "2px solid transparent",
                        }}
                        onClick={() => {
                            setSelectedRepo(repo);
                            setNewName(repo.name);
                            setConfirmDelete("");
                        }}
                    >
                        <span style={{ fontSize: 12 }}>{repo.private ? "🔒" : "📂"}</span>
                        <span className="file-name">{repo.name}</span>
                        <span className={`repo-visibility ${repo.private ? "private" : "public"}`}
                            style={{ fontSize: 9 }}>
                            {repo.private ? "private" : "public"}
                        </span>
                    </div>
                ))}
            </div>

            {/* Selected repo management */}
            {selectedRepo && (
                <div className="animate-fade-in" style={{
                    borderRadius: 10,
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border)",
                    overflow: "hidden",
                }}>
                    <div style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid var(--border)",
                        fontSize: 13,
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                    }}>
                        <span>⚙️ {selectedRepo.name}</span>
                        <button
                            className="btn btn-sm"
                            onClick={() => setSelectedRepo(null)}
                            style={{ padding: "2px 6px", fontSize: 10 }}
                        >
                            ✕
                        </button>
                    </div>

                    {/* Rename */}
                    <div style={{ padding: "10px 12px", borderBottom: "1px solid var(--border)" }}>
                        <label style={{ fontSize: 10, color: "var(--text-tertiary)", display: "block", marginBottom: 4 }}>
                            Rename Repository
                        </label>
                        <div className="input-group">
                            <input
                                className="branch-create-input"
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                placeholder="New repository name"
                                onKeyDown={(e) => e.key === "Enter" && handleRename()}
                            />
                            <button
                                className="btn btn-primary btn-sm"
                                onClick={handleRename}
                                disabled={!newName.trim() || newName === selectedRepo.name}
                                style={{ opacity: newName !== selectedRepo.name ? 1 : 0.5 }}
                            >
                                Rename
                            </button>
                        </div>
                    </div>

                    {/* Visibility Toggle */}
                    <div style={{ padding: "10px 12px", borderBottom: "1px solid var(--border)" }}>
                        <label style={{ fontSize: 10, color: "var(--text-tertiary)", display: "block", marginBottom: 6 }}>
                            Repository Visibility
                        </label>
                        <div style={{ display: "flex", gap: 6 }}>
                            <button
                                className={`btn btn-full btn-sm ${!selectedRepo.private ? "btn-primary" : ""}`}
                                onClick={() => onToggleVisibility(
                                    selectedRepo.owner?.login || selectedRepo.owner,
                                    selectedRepo.name,
                                    false
                                )}
                                style={{ flex: 1 }}
                            >
                                📂 Public
                            </button>
                            <button
                                className={`btn btn-full btn-sm ${selectedRepo.private ? "btn-primary" : ""}`}
                                onClick={() => onToggleVisibility(
                                    selectedRepo.owner?.login || selectedRepo.owner,
                                    selectedRepo.name,
                                    true
                                )}
                                style={{ flex: 1 }}
                            >
                                🔒 Private
                            </button>
                        </div>
                    </div>

                    {/* Danger Zone */}
                    <div style={{ padding: "10px 12px" }}>
                        <label style={{ fontSize: 10, color: "var(--error)", display: "block", marginBottom: 4 }}>
                            ⚠ Danger Zone
                        </label>
                        <div className="input-group">
                            <input
                                className="branch-create-input"
                                value={confirmDelete}
                                onChange={(e) => setConfirmDelete(e.target.value)}
                                placeholder={`Type "${selectedRepo.name}" to confirm delete`}
                                style={{
                                    borderColor: confirmDelete === selectedRepo.name ? "var(--error)" : undefined,
                                }}
                            />
                            <button
                                className="btn btn-danger btn-sm"
                                disabled={confirmDelete !== selectedRepo.name}
                                onClick={() => {
                                    onDelete(
                                        selectedRepo.owner?.login || selectedRepo.owner,
                                        selectedRepo.name
                                    );
                                    setSelectedRepo(null);
                                    setConfirmDelete("");
                                }}
                                style={{ opacity: confirmDelete === selectedRepo.name ? 1 : 0.5 }}
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
