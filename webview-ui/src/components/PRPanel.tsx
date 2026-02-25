import { useState } from "react";

interface PRPanelProps {
    prs: any[];
    onRefresh: () => void;
    onCreatePR: (data: any) => void;
    onMergePR: (number: number, method: string) => void;
}

export default function PRPanel({ prs, onRefresh, onCreatePR, onMergePR }: PRPanelProps) {
    const [showCreate, setShowCreate] = useState(false);
    const [title, setTitle] = useState("");
    const [body, setBody] = useState("");
    const [base, setBase] = useState("main");
    const [head, setHead] = useState("");

    const handleCreate = () => {
        if (title.trim() && head.trim()) {
            onCreatePR({ title, body, base, head });
            setShowCreate(false);
            setTitle("");
            setBody("");
            setHead("");
        }
    };

    return (
        <div className="animate-fade-in">
            <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
                <button className="btn btn-primary btn-full" onClick={() => setShowCreate(!showCreate)}>
                    {showCreate ? "Cancel" : "+ Create PR"}
                </button>
                <button className="btn" onClick={onRefresh}>↻</button>
            </div>

            {showCreate && (
                <div className="commit-section" style={{ marginBottom: 12 }}>
                    <input
                        className="branch-create-input"
                        placeholder="PR Title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        style={{ marginBottom: 6 }}
                    />
                    <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                        <input
                            className="branch-create-input"
                            placeholder="Head branch"
                            value={head}
                            onChange={(e) => setHead(e.target.value)}
                            style={{ flex: 1 }}
                        />
                        <span style={{ color: "var(--text-tertiary)", alignSelf: "center" }}>→</span>
                        <input
                            className="branch-create-input"
                            placeholder="Base branch"
                            value={base}
                            onChange={(e) => setBase(e.target.value)}
                            style={{ flex: 1 }}
                        />
                    </div>
                    <textarea
                        className="commit-input"
                        placeholder="PR Description (supports markdown)..."
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                    />
                    <div className="commit-actions">
                        <button className="btn btn-primary btn-full" onClick={handleCreate}>
                            Create Pull Request
                        </button>
                    </div>
                </div>
            )}

            <div className="section">
                <div className="section-header">
                    <span className="section-title">Pull Requests</span>
                    <span className="section-count">{prs.length}</span>
                </div>

                {prs.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">🔁</div>
                        <div className="empty-title">No open PRs</div>
                        <div className="empty-desc">Create a PR or refresh to load</div>
                    </div>
                ) : (
                    prs.map((pr, i) => (
                        <div
                            key={pr.id}
                            className="pr-card animate-slide-in"
                            style={{ animationDelay: `${i * 40}ms` }}
                        >
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <span className="pr-title">{pr.title}</span>
                                <span className="pr-number">#{pr.number}</span>
                                {pr.draft && (
                                    <span className="badge" style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)" }}>
                                        draft
                                    </span>
                                )}
                            </div>
                            <div className="pr-branches">
                                <span>{pr.headRef}</span>
                                <span className="pr-arrow">→</span>
                                <span>{pr.baseRef}</span>
                            </div>
                            <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
                                <button
                                    className="btn btn-primary btn-sm"
                                    onClick={() => onMergePR(pr.number, "merge")}
                                >
                                    Merge
                                </button>
                                <button
                                    className="btn btn-sm"
                                    onClick={() => onMergePR(pr.number, "squash")}
                                >
                                    Squash
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
