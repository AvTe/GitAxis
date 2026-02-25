interface ChangesPanelProps {
    changes: any[];
    commitMessage: string;
    pushProgress: number | null;
    onCommitMessageChange: (msg: string) => void;
    onStageFile: (path: string) => void;
    onUnstageFile: (path: string) => void;
    onStageAll: () => void;
    onCommit: () => void;
    onPush: () => void;
    onPull: () => void;
    onAISuggest: () => void;
}

export default function ChangesPanel({
    changes, commitMessage, pushProgress,
    onCommitMessageChange, onStageFile, onUnstageFile,
    onStageAll, onCommit, onPush, onPull, onAISuggest,
}: ChangesPanelProps) {
    const staged = changes.filter((f) => f.staged);
    const unstaged = changes.filter((f) => !f.staged);
    const sensitiveFiles = changes.filter((f) => f.isSensitive);

    return (
        <div className="animate-fade-in">
            {/* Security Warning */}
            {sensitiveFiles.length > 0 && (
                <div className="warning-banner">
                    <span className="warning-icon">🚨</span>
                    <div>
                        <strong>Sensitive files detected!</strong>
                        <div style={{ fontSize: 11, marginTop: 2, opacity: 0.8 }}>
                            {sensitiveFiles.map((f) => f.path).join(", ")}
                        </div>
                    </div>
                </div>
            )}

            {/* Commit Section */}
            <div className="commit-section">
                <textarea
                    className="commit-input"
                    placeholder="Write a commit message..."
                    value={commitMessage}
                    onChange={(e) => onCommitMessageChange(e.target.value)}
                />
                <div className="commit-actions">
                    <button className="btn btn-ai btn-full" onClick={onAISuggest}>
                        ✨ AI Suggest
                    </button>
                    <button
                        className="btn btn-primary btn-full"
                        onClick={onCommit}
                        disabled={!commitMessage.trim()}
                        style={{ opacity: commitMessage.trim() ? 1 : 0.5 }}
                    >
                        ✓ Commit
                    </button>
                </div>
                <div className="commit-actions">
                    <button className="btn btn-full" onClick={onPush}>
                        🚀 Push
                    </button>
                    <button className="btn btn-full" onClick={onPull}>
                        ⬇ Pull
                    </button>
                </div>
                {pushProgress !== null && (
                    <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${pushProgress}%` }} />
                    </div>
                )}
            </div>

            {/* Staged Files */}
            {staged.length > 0 && (
                <div className="section">
                    <div className="section-header">
                        <span className="section-title">Staged</span>
                        <span className="section-count">{staged.length}</span>
                    </div>
                    {staged.map((f, i) => (
                        <div
                            key={i}
                            className="file-item animate-slide-in"
                            style={{ animationDelay: `${i * 30}ms` }}
                            onClick={() => onUnstageFile(f.path)}
                        >
                            <div className={`file-status-dot ${f.status}`} />
                            <span className="file-name">{f.path}</span>
                            <span className="badge badge-staged">staged</span>
                            {f.isSensitive && <span className="badge badge-sensitive">⚠</span>}
                        </div>
                    ))}
                </div>
            )}

            {/* Unstaged Files */}
            <div className="section">
                <div className="section-header">
                    <span className="section-title">Changes</span>
                    <span className="section-count">{unstaged.length}</span>
                </div>
                {unstaged.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">✅</div>
                        <div className="empty-title">No changes</div>
                        <div className="empty-desc">Your working tree is clean</div>
                    </div>
                ) : (
                    <>
                        <div style={{ marginBottom: 6 }}>
                            <button className="btn btn-full btn-sm" onClick={onStageAll}>
                                Stage All ({unstaged.length} files)
                            </button>
                        </div>
                        {unstaged.map((f, i) => (
                            <div
                                key={i}
                                className="file-item animate-slide-in"
                                style={{ animationDelay: `${i * 30}ms` }}
                                onClick={() => onStageFile(f.path)}
                            >
                                <div className={`file-status-dot ${f.status}`} />
                                <span className="file-name">{f.path}</span>
                                {f.isSensitive && <span className="badge badge-sensitive">⚠ sensitive</span>}
                            </div>
                        ))}
                    </>
                )}
            </div>
        </div>
    );
}
