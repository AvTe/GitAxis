import { useEffect, useRef, useState, useCallback } from "react";

interface GraphCommit {
    hash: string;
    abbreviatedHash: string;
    date: string;
    message: string;
    author: string;
    email: string;
    refs: string;
    parents: string[];
    branches: string[];
    isHead: boolean;
    lane: number;
}

interface CommitGraphProps {
    commits: GraphCommit[];
    onRefresh: () => void;
}

const LANE_COLORS = [
    "#a78bfa", // purple
    "#34d399", // emerald
    "#f472b6", // pink
    "#60a5fa", // blue
    "#fbbf24", // amber
    "#f87171", // red
    "#2dd4bf", // teal
    "#fb923c", // orange
    "#818cf8", // indigo
    "#a3e635", // lime
];

const ROW_HEIGHT = 44;
const LANE_WIDTH = 20;
const GRAPH_PADDING = 16;
const DOT_RADIUS = 5;
const HEAD_RADIUS = 7;

function timeAgo(dateStr: string): string {
    const s = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (s < 60) return `${s}s`;
    if (s < 3600) return `${Math.floor(s / 60)}m`;
    if (s < 86400) return `${Math.floor(s / 3600)}h`;
    return `${Math.floor(s / 86400)}d`;
}

export default function CommitGraph({ commits, onRefresh }: CommitGraphProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

    const maxLane = Math.max(0, ...commits.map((c) => c.lane));
    const graphWidth = GRAPH_PADDING * 2 + (maxLane + 1) * LANE_WIDTH;

    // Draw the graph on canvas
    const drawGraph = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const dpr = window.devicePixelRatio || 1;
        const width = graphWidth;
        const height = commits.length * ROW_HEIGHT;

        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, width, height);

        const commitMap = new Map<string, number>();
        commits.forEach((c, i) => commitMap.set(c.hash, i));

        // Draw connections (edges)
        for (let i = 0; i < commits.length; i++) {
            const commit = commits[i];
            const x = GRAPH_PADDING + commit.lane * LANE_WIDTH;
            const y = i * ROW_HEIGHT + ROW_HEIGHT / 2;

            for (const parentHash of commit.parents) {
                const parentIdx = commitMap.get(parentHash);
                if (parentIdx === undefined) continue;

                const parent = commits[parentIdx];
                const px = GRAPH_PADDING + parent.lane * LANE_WIDTH;
                const py = parentIdx * ROW_HEIGHT + ROW_HEIGHT / 2;

                ctx.beginPath();
                ctx.strokeStyle = LANE_COLORS[commit.lane % LANE_COLORS.length];
                ctx.lineWidth = 2;
                ctx.globalAlpha = 0.7;

                if (commit.lane === parent.lane) {
                    // Straight line
                    ctx.moveTo(x, y);
                    ctx.lineTo(px, py);
                } else {
                    // Curved line for branch/merge
                    ctx.moveTo(x, y);
                    const midY = y + (py - y) * 0.4;
                    ctx.bezierCurveTo(x, midY, px, midY, px, py);
                }

                ctx.stroke();
                ctx.globalAlpha = 1;
            }
        }

        // Draw dots
        for (let i = 0; i < commits.length; i++) {
            const commit = commits[i];
            const x = GRAPH_PADDING + commit.lane * LANE_WIDTH;
            const y = i * ROW_HEIGHT + ROW_HEIGHT / 2;
            const color = LANE_COLORS[commit.lane % LANE_COLORS.length];
            const isHovered = hoveredIndex === i;
            const isSelected = selectedIndex === i;

            // Outer glow for HEAD or hovered
            if (commit.isHead || isHovered || isSelected) {
                ctx.beginPath();
                const glowGrad = ctx.createRadialGradient(x, y, 0, x, y, 14);
                glowGrad.addColorStop(0, color + "60");
                glowGrad.addColorStop(1, color + "00");
                ctx.fillStyle = glowGrad;
                ctx.arc(x, y, 14, 0, Math.PI * 2);
                ctx.fill();
            }

            // Main dot
            const radius = commit.isHead ? HEAD_RADIUS : DOT_RADIUS;
            ctx.beginPath();
            ctx.fillStyle = color;
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();

            // Inner highlight for HEAD
            if (commit.isHead) {
                ctx.beginPath();
                ctx.fillStyle = "#ffffff";
                ctx.arc(x, y, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }, [commits, graphWidth, hoveredIndex, selectedIndex]);

    useEffect(() => {
        drawGraph();
    }, [drawGraph]);

    if (commits.length === 0) {
        return (
            <div className="empty-state animate-fade-in">
                <div className="empty-icon">🌳</div>
                <div className="empty-title">No graph data</div>
                <div className="empty-desc">Commit history will appear as a visual tree</div>
                <button className="btn btn-primary btn-sm" onClick={onRefresh} style={{ marginTop: 8 }}>
                    Load Graph
                </button>
            </div>
        );
    }

    return (
        <div className="animate-fade-in">
            <div className="section-header" style={{ marginBottom: 8 }}>
                <span className="section-title">Commit Tree</span>
                <button className="btn btn-sm" onClick={onRefresh} style={{ padding: "2px 8px" }}>↻</button>
            </div>

            <div
                ref={containerRef}
                className="commit-graph-container"
                style={{
                    position: "relative",
                    overflowY: "auto",
                    overflowX: "hidden",
                    maxHeight: "calc(100vh - 200px)",
                }}
            >
                {/* Canvas for graph lines and dots */}
                <div style={{ display: "flex", minHeight: commits.length * ROW_HEIGHT }}>
                    <div style={{ width: graphWidth, flexShrink: 0, position: "relative" }}>
                        <canvas ref={canvasRef} style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none" }} />
                    </div>

                    {/* Commit info rows */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                        {commits.map((commit, i) => (
                            <div
                                key={commit.hash}
                                className={`graph-row ${hoveredIndex === i ? "hovered" : ""} ${selectedIndex === i ? "selected" : ""}`}
                                style={{
                                    height: ROW_HEIGHT,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 8,
                                    padding: "0 8px",
                                    cursor: "pointer",
                                    borderRadius: 6,
                                    transition: "background 0.15s",
                                    background: selectedIndex === i
                                        ? "rgba(167, 139, 250, 0.12)"
                                        : hoveredIndex === i
                                            ? "rgba(255,255,255,0.04)"
                                            : "transparent",
                                }}
                                onMouseEnter={() => setHoveredIndex(i)}
                                onMouseLeave={() => setHoveredIndex(null)}
                                onClick={() => setSelectedIndex(selectedIndex === i ? null : i)}
                            >
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{
                                        whiteSpace: "nowrap",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        fontSize: 12,
                                        fontWeight: commit.isHead ? 600 : 400,
                                        color: commit.isHead ? "var(--accent-light)" : "var(--text-primary)",
                                    }}>
                                        {commit.message}
                                    </div>
                                    <div style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 6,
                                        fontSize: 10,
                                        color: "var(--text-tertiary)",
                                        marginTop: 1,
                                    }}>
                                        <span style={{ fontFamily: "var(--font-mono)", color: "var(--accent)" }}>
                                            {commit.abbreviatedHash}
                                        </span>
                                        <span>{commit.author}</span>
                                        <span>{timeAgo(commit.date)}</span>
                                    </div>
                                </div>

                                {/* Branch badges */}
                                {commit.branches.length > 0 && (
                                    <div style={{ display: "flex", gap: 3, flexShrink: 0 }}>
                                        {commit.branches.slice(0, 2).map((b) => (
                                            <span
                                                key={b}
                                                className="badge"
                                                style={{
                                                    fontSize: 9,
                                                    padding: "1px 5px",
                                                    background: commit.isHead
                                                        ? "var(--accent)"
                                                        : "var(--bg-tertiary)",
                                                    color: commit.isHead
                                                        ? "#fff"
                                                        : "var(--text-secondary)",
                                                }}
                                            >
                                                {b}
                                            </span>
                                        ))}
                                        {commit.branches.length > 2 && (
                                            <span className="badge" style={{ fontSize: 9, padding: "1px 4px" }}>
                                                +{commit.branches.length - 2}
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Selected commit detail */}
            {selectedIndex !== null && commits[selectedIndex] && (
                <div className="commit-detail animate-fade-in" style={{
                    marginTop: 12,
                    padding: 12,
                    borderRadius: 10,
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border)",
                }}>
                    <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6, color: "var(--text-primary)" }}>
                        {commits[selectedIndex].message}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "4px 12px", fontSize: 11, color: "var(--text-secondary)" }}>
                        <span style={{ color: "var(--text-tertiary)" }}>Hash</span>
                        <span style={{ fontFamily: "var(--font-mono)" }}>{commits[selectedIndex].hash}</span>
                        <span style={{ color: "var(--text-tertiary)" }}>Author</span>
                        <span>{commits[selectedIndex].author} &lt;{commits[selectedIndex].email}&gt;</span>
                        <span style={{ color: "var(--text-tertiary)" }}>Date</span>
                        <span>{new Date(commits[selectedIndex].date).toLocaleString()}</span>
                        <span style={{ color: "var(--text-tertiary)" }}>Parents</span>
                        <span style={{ fontFamily: "var(--font-mono)" }}>
                            {commits[selectedIndex].parents.map((p) => p.substring(0, 7)).join(", ") || "none (initial)"}
                        </span>
                        {commits[selectedIndex].refs && (
                            <>
                                <span style={{ color: "var(--text-tertiary)" }}>Refs</span>
                                <span>{commits[selectedIndex].refs}</span>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
