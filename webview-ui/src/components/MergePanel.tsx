import { useState } from "react";

interface MergePreviewData {
    canMerge: boolean;
    hasConflicts: boolean;
    conflictFiles: string[];
    commitsBehind: number;
    commitsAhead: number;
    filesToChange: string[];
}

interface MergePanelProps {
    branches: any[];
    currentBranch: string;
    mergePreview: MergePreviewData | null;
    onPreview: (branch: string) => void;
    onMerge: (branch: string) => void;
}

export default function MergePanel({
    branches, currentBranch, mergePreview, onPreview, onMerge,
}: MergePanelProps) {
    const [targetBranch, setTargetBranch] = useState("");

    const otherBranches = branches.filter((b) => !b.current);

    return (
        <div className="animate-fade-in">
            <div className="section-header" style={{ marginBottom: 10 }}>
                <span className="section-title">Merge Preview</span>
            </div>

            {/* Branch selection */}
            <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 11, color: "var(--text-secondary)", display: "block", marginBottom: 4 }}>
                    Merge into <strong style={{ color: "var(--accent-light)" }}>{currentBranch}</strong>
                </label>
                <div className="input-group">
                    <select
                        className="branch-create-input"
                        value={targetBranch}
                        onChange={(e) => setTargetBranch(e.target.value)}
                        style={{ flex: 1, background: "var(--bg-tertiary)", color: "var(--text-primary)", border: "1px solid var(--border)", borderRadius: 6, padding: "6px 8px", fontSize: 12 }}
                    >
                        <option value="">Select branch to merge...</option>
                        {otherBranches.map((b) => (
                            <option key={b.name} value={b.name}>{b.name}</option>
                        ))}
                    </select>
                    <button
                        className="btn btn-primary btn-sm"
                        onClick={() => targetBranch && onPreview(targetBranch)}
                        disabled={!targetBranch}
                        style={{ opacity: targetBranch ? 1 : 0.5 }}
                    >
                        Preview
                    </button>
                </div>
            </div>

            {/* Preview Result */}
            {mergePreview && targetBranch && (
                <div className="animate-fade-in">
                    {/* Status Banner */}
                    <div
                        style={{
                            padding: "10px 12px",
                            borderRadius: 8,
                            marginBottom: 10,
                            border: `1px solid ${mergePreview.canMerge ? "var(--success)" : "var(--error)"}`,
                            background: mergePreview.canMerge
                                ? "rgba(52, 211, 153, 0.08)"
                                : "rgba(248, 113, 113, 0.08)",
                        }}
                    >
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                            <span style={{ fontSize: 16 }}>{mergePreview.canMerge ? "✅" : "⚠️"}</span>
                            <strong style={{
                                fontSize: 13,
                                color: mergePreview.canMerge ? "var(--success)" : "var(--error)",
                            }}>
                                {mergePreview.canMerge ? "Clean merge possible" : "Merge conflicts detected"}
                            </strong>
                        </div>
                        <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                            {mergePreview.canMerge
                                ? `${targetBranch} can be cleanly merged into ${currentBranch}`
                                : `${mergePreview.conflictFiles.length} file(s) have conflicts`}
                        </div>
                    </div>

                    {/* Stats */}
                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 8,
                        marginBottom: 10,
                    }}>
                        <div style={{
                            padding: "8px 10px",
                            borderRadius: 8,
                            background: "var(--bg-secondary)",
                            border: "1px solid var(--border)",
                            textAlign: "center",
                        }}>
                            <div style={{ fontSize: 18, fontWeight: 700, color: "var(--success)" }}>
                                +{mergePreview.commitsAhead}
                            </div>
                            <div style={{ fontSize: 10, color: "var(--text-tertiary)" }}>ahead</div>
                        </div>
                        <div style={{
                            padding: "8px 10px",
                            borderRadius: 8,
                            background: "var(--bg-secondary)",
                            border: "1px solid var(--border)",
                            textAlign: "center",
                        }}>
                            <div style={{ fontSize: 18, fontWeight: 700, color: "var(--warning)" }}>
                                -{mergePreview.commitsBehind}
                            </div>
                            <div style={{ fontSize: 10, color: "var(--text-tertiary)" }}>behind</div>
                        </div>
                    </div>

                    {/* Files to change */}
                    {mergePreview.filesToChange.length > 0 && (
                        <div className="section" style={{ marginBottom: 10 }}>
                            <div className="section-header">
                                <span className="section-title" style={{ fontSize: 11 }}>Files to change</span>
                                <span className="section-count">{mergePreview.filesToChange.length}</span>
                            </div>
                            {mergePreview.filesToChange.slice(0, 20).map((f, i) => (
                                <div
                                    key={f}
                                    className="file-item animate-slide-in"
                                    style={{ animationDelay: `${i * 20}ms`, padding: "4px 8px" }}
                                >
                                    <div className={`file-status-dot ${mergePreview.conflictFiles.includes(f) ? "deleted" : "modified"}`} />
                                    <span className="file-name" style={{ fontSize: 11 }}>{f}</span>
                                    {mergePreview.conflictFiles.includes(f) && (
                                        <span className="badge badge-sensitive" style={{ fontSize: 9 }}>conflict</span>
                                    )}
                                </div>
                            ))}
                            {mergePreview.filesToChange.length > 20 && (
                                <div style={{ fontSize: 10, color: "var(--text-tertiary)", padding: "4px 8px" }}>
                                    ... and {mergePreview.filesToChange.length - 20} more files
                                </div>
                            )}
                        </div>
                    )}

                    {/* Conflict files */}
                    {mergePreview.conflictFiles.length > 0 && (
                        <div className="warning-banner" style={{ marginBottom: 10 }}>
                            <span className="warning-icon">💥</span>
                            <div>
                                <strong>Conflicting files:</strong>
                                <div style={{ fontSize: 11, marginTop: 2 }}>
                                    {mergePreview.conflictFiles.join(", ")}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Action */}
                    <button
                        className={`btn btn-full ${mergePreview.canMerge ? "btn-primary" : "btn-danger"}`}
                        onClick={() => onMerge(targetBranch)}
                        style={{ marginTop: 4 }}
                    >
                        {mergePreview.canMerge
                            ? `🔀 Merge ${targetBranch} → ${currentBranch}`
                            : `⚠ Force Merge (may create conflicts)`}
                    </button>
                </div>
            )}

            {/* No preview yet */}
            {!mergePreview && !targetBranch && (
                <div className="empty-state">
                    <div className="empty-icon">🔀</div>
                    <div className="empty-title">Select a branch</div>
                    <div className="empty-desc">Choose a branch and preview before merging</div>
                </div>
            )}
        </div>
    );
}
