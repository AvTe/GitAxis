import { useState } from "react";

interface Conflict {
    file: string;
    oursContent: string;
    theirsContent: string;
    baseContent: string;
}

interface ConflictResolverProps {
    conflicts: Conflict[];
    onResolve: (file: string, content: string) => void;
    onRefresh: () => void;
}

export default function ConflictResolver({ conflicts, onResolve, onRefresh }: ConflictResolverProps) {
    const [activeFile, setActiveFile] = useState<string | null>(
        conflicts.length > 0 ? conflicts[0].file : null
    );
    const [resolveMode, setResolveMode] = useState<"ours" | "theirs" | "manual">("manual");
    const [manualContent, setManualContent] = useState("");

    const activeConflict = conflicts.find((c) => c.file === activeFile);

    const handleResolve = () => {
        if (!activeFile) return;
        let content = "";
        if (resolveMode === "ours") {
            content = activeConflict?.oursContent || "";
        } else if (resolveMode === "theirs") {
            content = activeConflict?.theirsContent || "";
        } else {
            content = manualContent;
        }
        onResolve(activeFile, content);
    };

    if (conflicts.length === 0) {
        return (
            <div className="empty-state animate-fade-in">
                <div className="empty-icon">🎉</div>
                <div className="empty-title">No conflicts</div>
                <div className="empty-desc">All merge conflicts have been resolved</div>
                <button className="btn btn-sm" onClick={onRefresh} style={{ marginTop: 8 }}>
                    Check Again
                </button>
            </div>
        );
    }

    return (
        <div className="animate-fade-in">
            <div className="section-header" style={{ marginBottom: 8 }}>
                <span className="section-title">Conflict Resolver</span>
                <span className="section-count">{conflicts.length}</span>
            </div>

            {/* Conflict file list */}
            <div style={{ marginBottom: 10 }}>
                {conflicts.map((c, i) => (
                    <div
                        key={c.file}
                        className="file-item animate-slide-in"
                        style={{
                            animationDelay: `${i * 30}ms`,
                            background: activeFile === c.file ? "rgba(167, 139, 250, 0.1)" : undefined,
                            borderLeft: activeFile === c.file ? "2px solid var(--accent)" : "2px solid transparent",
                        }}
                        onClick={() => {
                            setActiveFile(c.file);
                            setManualContent(c.oursContent);
                            setResolveMode("manual");
                        }}
                    >
                        <div className="file-status-dot deleted" />
                        <span className="file-name">{c.file}</span>
                        <span className="badge badge-sensitive" style={{ fontSize: 9 }}>conflict</span>
                    </div>
                ))}
            </div>

            {/* Resolution UI */}
            {activeConflict && (
                <div style={{
                    borderRadius: 10,
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border)",
                    overflow: "hidden",
                }}>
                    {/* Header */}
                    <div style={{
                        padding: "8px 12px",
                        borderBottom: "1px solid var(--border)",
                        fontSize: 12,
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                    }}>
                        <span>💥</span>
                        <span>{activeConflict.file}</span>
                    </div>

                    {/* Mode selector */}
                    <div style={{
                        display: "flex",
                        gap: 4,
                        padding: "8px 10px",
                        borderBottom: "1px solid var(--border)",
                    }}>
                        {([
                            { key: "ours", label: "Accept Ours", icon: "🔵" },
                            { key: "theirs", label: "Accept Theirs", icon: "🟢" },
                            { key: "manual", label: "Manual Edit", icon: "✏️" },
                        ] as const).map((mode) => (
                            <button
                                key={mode.key}
                                className={`btn btn-sm ${resolveMode === mode.key ? "btn-primary" : ""}`}
                                onClick={() => {
                                    setResolveMode(mode.key);
                                    if (mode.key === "ours") setManualContent(activeConflict.oursContent);
                                    if (mode.key === "theirs") setManualContent(activeConflict.theirsContent);
                                }}
                                style={{ flex: 1, fontSize: 10 }}
                            >
                                {mode.icon} {mode.label}
                            </button>
                        ))}
                    </div>

                    {/* Diff view */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderBottom: "1px solid var(--border)" }}>
                        {/* Ours */}
                        <div style={{ borderRight: "1px solid var(--border)" }}>
                            <div style={{
                                padding: "6px 10px",
                                fontSize: 10,
                                fontWeight: 600,
                                color: "#60a5fa",
                                background: "rgba(96, 165, 250, 0.06)",
                                borderBottom: "1px solid var(--border)",
                            }}>
                                OURS (current)
                            </div>
                            <pre style={{
                                padding: 10,
                                fontSize: 11,
                                fontFamily: "var(--font-mono)",
                                whiteSpace: "pre-wrap",
                                wordBreak: "break-all",
                                maxHeight: 150,
                                overflow: "auto",
                                margin: 0,
                                color: resolveMode === "ours" ? "var(--text-primary)" : "var(--text-tertiary)",
                                background: resolveMode === "ours" ? "rgba(96, 165, 250, 0.05)" : "transparent",
                            }}>
                                {activeConflict.oursContent || "(empty)"}
                            </pre>
                        </div>

                        {/* Theirs */}
                        <div>
                            <div style={{
                                padding: "6px 10px",
                                fontSize: 10,
                                fontWeight: 600,
                                color: "#34d399",
                                background: "rgba(52, 211, 153, 0.06)",
                                borderBottom: "1px solid var(--border)",
                            }}>
                                THEIRS (incoming)
                            </div>
                            <pre style={{
                                padding: 10,
                                fontSize: 11,
                                fontFamily: "var(--font-mono)",
                                whiteSpace: "pre-wrap",
                                wordBreak: "break-all",
                                maxHeight: 150,
                                overflow: "auto",
                                margin: 0,
                                color: resolveMode === "theirs" ? "var(--text-primary)" : "var(--text-tertiary)",
                                background: resolveMode === "theirs" ? "rgba(52, 211, 153, 0.05)" : "transparent",
                            }}>
                                {activeConflict.theirsContent || "(empty)"}
                            </pre>
                        </div>
                    </div>

                    {/* Manual edit area */}
                    {resolveMode === "manual" && (
                        <div style={{ padding: 10 }}>
                            <label style={{ fontSize: 10, color: "var(--text-tertiary)", display: "block", marginBottom: 4 }}>
                                Resolved content:
                            </label>
                            <textarea
                                value={manualContent}
                                onChange={(e) => setManualContent(e.target.value)}
                                style={{
                                    width: "100%",
                                    minHeight: 100,
                                    background: "var(--bg-tertiary)",
                                    border: "1px solid var(--border)",
                                    borderRadius: 6,
                                    color: "var(--text-primary)",
                                    fontFamily: "var(--font-mono)",
                                    fontSize: 11,
                                    padding: 8,
                                    resize: "vertical",
                                }}
                            />
                        </div>
                    )}

                    {/* Resolve button */}
                    <div style={{ padding: "8px 10px" }}>
                        <button className="btn btn-primary btn-full" onClick={handleResolve}>
                            ✓ Resolve & Stage {activeConflict.file}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
