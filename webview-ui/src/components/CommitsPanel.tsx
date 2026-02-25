function timeAgo(dateStr: string): string {
    const s = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    return `${Math.floor(s / 86400)}d ago`;
}

export default function CommitsPanel({ commits }: { commits: any[] }) {
    if (commits.length === 0) {
        return (
            <div className="empty-state animate-fade-in">
                <div className="empty-icon">📜</div>
                <div className="empty-title">No commits yet</div>
                <div className="empty-desc">Make your first commit to see it here</div>
            </div>
        );
    }

    return (
        <div className="section animate-fade-in">
            <div className="section-header">
                <span className="section-title">Recent Commits</span>
                <span className="section-count">{commits.length}</span>
            </div>
            {commits.map((c, i) => (
                <div
                    key={c.hash}
                    className="commit-log-item animate-slide-in"
                    style={{ animationDelay: `${i * 40}ms` }}
                >
                    <div className="commit-timeline">
                        <div className="commit-dot" />
                        {i < commits.length - 1 && <div className="commit-line" />}
                    </div>
                    <div className="commit-info">
                        <div className="commit-msg">{c.message}</div>
                        <div className="commit-meta">
                            <span>{c.author}</span>
                            <span>·</span>
                            <span>{timeAgo(c.date)}</span>
                            <span className="commit-hash">{c.hash.substring(0, 7)}</span>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
