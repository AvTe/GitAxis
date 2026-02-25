import { useEffect, useState } from "react";
import vscode from "../vscodeApi";

interface AuthorStats {
    name: string;
    email: string;
    commits: number;
    percentage: number;
    latestCommit: string;
    firstCommit: string;
}

interface TeamStatsData {
    totalCommits: number;
    authors: AuthorStats[];
    commitsByDay: { day: string; count: number }[];
    commitsByHour: number[];
    avgCommitsPerDay: number;
    topFiles: { file: string; changes: number }[];
    codeChurn: { additions: number; deletions: number };
}

const LANE_COLORS = ["#a78bfa", "#34d399", "#f472b6", "#60a5fa", "#fbbf24", "#f87171", "#2dd4bf", "#c084fc"];

export default function TeamAnalytics() {
    const [stats, setStats] = useState<TeamStatsData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        vscode.postMessage({ type: "ai:teamStats" });

        const handler = (event: MessageEvent) => {
            const { type, data } = event.data;
            if (type === "team:stats") {
                setStats(data);
                setLoading(false);
            }
        };
        window.addEventListener("message", handler);
        return () => window.removeEventListener("message", handler);
    }, []);

    const refresh = () => {
        setLoading(true);
        vscode.postMessage({ type: "ai:teamStats" });
    };

    if (loading) {
        return (
            <div className="loading">
                <div className="spinner" />
                <span className="loading-text">Analyzing team activity...</span>
            </div>
        );
    }

    if (!stats) {
        return (
            <div className="empty-state">
                <div className="empty-icon">📊</div>
                <div className="empty-title">No analytics available</div>
                <div className="empty-desc">Open a Git repository to see team stats</div>
            </div>
        );
    }

    const maxDayCount = Math.max(...stats.commitsByDay.map((d) => d.count), 1);
    const maxHourCount = Math.max(...stats.commitsByHour, 1);
    const maxFileChanges = stats.topFiles.length > 0 ? stats.topFiles[0].changes : 1;

    return (
        <div className="team-analytics">
            {/* Header */}
            <div className="analytics-header">
                <div className="analytics-header-left">
                    <span style={{ fontSize: 20 }}>📊</span>
                    <div>
                        <div className="analytics-title">Team Analytics</div>
                        <div className="analytics-subtitle">Based on last {stats.totalCommits} commits</div>
                    </div>
                </div>
                <button className="btn btn-small" onClick={refresh}>↻</button>
            </div>

            {/* Summary Cards */}
            <div className="analytics-summary">
                <div className="analytics-card">
                    <div className="analytics-card-value">{stats.totalCommits}</div>
                    <div className="analytics-card-label">Total Commits</div>
                </div>
                <div className="analytics-card">
                    <div className="analytics-card-value">{stats.authors.length}</div>
                    <div className="analytics-card-label">Contributors</div>
                </div>
                <div className="analytics-card">
                    <div className="analytics-card-value">{stats.avgCommitsPerDay}</div>
                    <div className="analytics-card-label">Commits/Day</div>
                </div>
                <div className="analytics-card">
                    <div className="analytics-card-value" style={{ color: "#34d399" }}>+{stats.codeChurn.additions.toLocaleString()}</div>
                    <div className="analytics-card-label">Additions</div>
                </div>
            </div>

            {/* Contributors  */}
            <div className="analytics-section">
                <div className="analytics-section-title">👥 Contributors</div>
                {stats.authors.map((author, i) => (
                    <div key={author.email} className="contributor-row">
                        <div className="contributor-avatar" style={{ background: LANE_COLORS[i % LANE_COLORS.length] }}>
                            {author.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="contributor-info">
                            <div className="contributor-name">{author.name}</div>
                            <div className="contributor-email">{author.email}</div>
                        </div>
                        <div className="contributor-stats">
                            <div className="contributor-commits">{author.commits} commits</div>
                            <div className="contributor-bar-bg">
                                <div
                                    className="contributor-bar-fill"
                                    style={{
                                        width: `${author.percentage}%`,
                                        background: LANE_COLORS[i % LANE_COLORS.length],
                                    }}
                                />
                            </div>
                            <div className="contributor-pct">{author.percentage}%</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Commits by Day */}
            <div className="analytics-section">
                <div className="analytics-section-title">📅 Activity by Day</div>
                <div className="day-chart">
                    {stats.commitsByDay.map((d) => (
                        <div key={d.day} className="day-bar-container">
                            <div className="day-bar-wrapper">
                                <div
                                    className="day-bar"
                                    style={{ height: `${(d.count / maxDayCount) * 100}%` }}
                                />
                            </div>
                            <div className="day-label">{d.day}</div>
                            <div className="day-count">{d.count}</div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Commits by Hour */}
            <div className="analytics-section">
                <div className="analytics-section-title">🕐 Activity by Hour</div>
                <div className="hour-chart">
                    {stats.commitsByHour.map((count, hour) => (
                        <div key={hour} className="hour-bar-container" title={`${hour}:00 — ${count} commits`}>
                            <div
                                className="hour-bar"
                                style={{
                                    height: `${(count / maxHourCount) * 100}%`,
                                    opacity: count > 0 ? 0.4 + (count / maxHourCount) * 0.6 : 0.15,
                                }}
                            />
                            {hour % 6 === 0 && <div className="hour-label">{hour}h</div>}
                        </div>
                    ))}
                </div>
            </div>

            {/* Top Changed Files */}
            {stats.topFiles.length > 0 && (
                <div className="analytics-section">
                    <div className="analytics-section-title">📁 Most Changed Files</div>
                    {stats.topFiles.map((f, i) => (
                        <div key={f.file} className="file-change-row">
                            <div className="file-change-name" title={f.file}>
                                {f.file.split("/").pop()}
                            </div>
                            <div className="file-change-bar-bg">
                                <div
                                    className="file-change-bar-fill"
                                    style={{
                                        width: `${(f.changes / maxFileChanges) * 100}%`,
                                        background: LANE_COLORS[i % LANE_COLORS.length],
                                    }}
                                />
                            </div>
                            <div className="file-change-count">{f.changes.toLocaleString()}</div>
                        </div>
                    ))}
                </div>
            )}

            {/* Code Churn */}
            <div className="analytics-section">
                <div className="analytics-section-title">🔄 Code Churn</div>
                <div className="churn-bar-container">
                    <div className="churn-bar-row">
                        <span className="churn-label" style={{ color: "#34d399" }}>+ Additions</span>
                        <div className="churn-bar-bg">
                            <div
                                className="churn-bar-fill churn-add"
                                style={{
                                    width: `${(stats.codeChurn.additions / (stats.codeChurn.additions + stats.codeChurn.deletions || 1)) * 100}%`,
                                }}
                            />
                        </div>
                        <span className="churn-value">{stats.codeChurn.additions.toLocaleString()}</span>
                    </div>
                    <div className="churn-bar-row">
                        <span className="churn-label" style={{ color: "#f87171" }}>− Deletions</span>
                        <div className="churn-bar-bg">
                            <div
                                className="churn-bar-fill churn-del"
                                style={{
                                    width: `${(stats.codeChurn.deletions / (stats.codeChurn.additions + stats.codeChurn.deletions || 1)) * 100}%`,
                                }}
                            />
                        </div>
                        <span className="churn-value">{stats.codeChurn.deletions.toLocaleString()}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
