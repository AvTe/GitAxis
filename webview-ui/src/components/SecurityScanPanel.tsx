import { useEffect, useState } from "react";
import vscode from "../vscodeApi";

interface SecurityFinding {
    severity: "critical" | "high" | "medium" | "low";
    icon: string;
    title: string;
    file: string;
    line: number;
    snippet: string;
    suggestion: string;
}

export default function SecurityScanPanel() {
    const [findings, setFindings] = useState<SecurityFinding[]>([]);
    const [loading, setLoading] = useState(false);
    const [scanned, setScanned] = useState(false);
    const [expandedFinding, setExpandedFinding] = useState<number | null>(null);
    const [filterSeverity, setFilterSeverity] = useState<string>("all");

    useEffect(() => {
        const handler = (event: MessageEvent) => {
            const { type, data } = event.data;
            if (type === "security:findings") {
                setFindings(data);
                setLoading(false);
                setScanned(true);
            }
        };
        window.addEventListener("message", handler);
        return () => window.removeEventListener("message", handler);
    }, []);

    const runScan = () => {
        setLoading(true);
        setScanned(false);
        vscode.postMessage({ type: "ai:deepSecurityScan" });
    };

    const filteredFindings = filterSeverity === "all"
        ? findings
        : findings.filter((f) => f.severity === filterSeverity);

    const severityStats = {
        critical: findings.filter((f) => f.severity === "critical").length,
        high: findings.filter((f) => f.severity === "high").length,
        medium: findings.filter((f) => f.severity === "medium").length,
        low: findings.filter((f) => f.severity === "low").length,
    };

    const severityColors: Record<string, string> = {
        critical: "#ef4444",
        high: "#f97316",
        medium: "#eab308",
        low: "#3b82f6",
    };

    return (
        <div className="security-panel">
            {/* Header */}
            <div className="security-header">
                <div className="security-header-left">
                    <span style={{ fontSize: 22 }}>🛡️</span>
                    <div>
                        <div className="security-title">Security Scanner</div>
                        <div className="security-subtitle">Detect secrets & sensitive data before pushing</div>
                    </div>
                </div>
                <button
                    className={`btn btn-primary ${loading ? "btn-loading" : ""}`}
                    onClick={runScan}
                    disabled={loading}
                >
                    {loading ? "Scanning..." : "🔍 Scan Now"}
                </button>
            </div>

            {/* Not yet scanned */}
            {!scanned && !loading && (
                <div className="security-welcome">
                    <div className="security-welcome-icon">🔒</div>
                    <div className="security-welcome-title">Pre-Push Security Check</div>
                    <div className="security-welcome-desc">
                        Scan your staged changes for hardcoded passwords, API keys,
                        tokens, private keys, and other sensitive information before pushing.
                    </div>
                    <div className="security-patterns">
                        <div className="security-pattern-title">Detects:</div>
                        <div className="security-pattern-grid">
                            <span className="security-pattern">🔑 API Keys</span>
                            <span className="security-pattern">🔐 Passwords</span>
                            <span className="security-pattern">🪪 Tokens</span>
                            <span className="security-pattern">📜 Private Keys</span>
                            <span className="security-pattern">☁️ AWS Creds</span>
                            <span className="security-pattern">🐙 GitHub Tokens</span>
                            <span className="security-pattern">🧠 OpenAI Keys</span>
                            <span className="security-pattern">🗄️ DB Credentials</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Loading */}
            {loading && (
                <div className="loading">
                    <div className="spinner" />
                    <span className="loading-text">Scanning for vulnerabilities...</span>
                </div>
            )}

            {/* Results */}
            {scanned && !loading && (
                <>
                    {/* Score header */}
                    <div className={`security-score ${findings.length === 0 ? "score-pass" : "score-fail"}`}>
                        <div className="security-score-icon">
                            {findings.length === 0 ? "✅" : "⚠️"}
                        </div>
                        <div className="security-score-text">
                            {findings.length === 0
                                ? "No security issues found — safe to push!"
                                : `${findings.length} potential issue${findings.length > 1 ? "s" : ""} found`}
                        </div>
                    </div>

                    {/* Severity stats */}
                    {findings.length > 0 && (
                        <div className="severity-summary">
                            {Object.entries(severityStats)
                                .filter(([, count]) => count > 0)
                                .map(([sev, count]) => (
                                    <button
                                        key={sev}
                                        className={`severity-badge ${filterSeverity === sev ? "active" : ""}`}
                                        style={{
                                            borderColor: severityColors[sev],
                                            backgroundColor: filterSeverity === sev ? severityColors[sev] + "33" : "transparent",
                                            color: severityColors[sev],
                                        }}
                                        onClick={() => setFilterSeverity(filterSeverity === sev ? "all" : sev)}
                                    >
                                        {count} {sev}
                                    </button>
                                ))}
                            {filterSeverity !== "all" && (
                                <button className="severity-badge" onClick={() => setFilterSeverity("all")} style={{ color: "#888" }}>
                                    Show All
                                </button>
                            )}
                        </div>
                    )}

                    {/* Findings list */}
                    <div className="security-findings">
                        {filteredFindings.map((finding, i) => (
                            <div
                                key={i}
                                className={`finding-card severity-${finding.severity}`}
                                onClick={() => setExpandedFinding(expandedFinding === i ? null : i)}
                            >
                                <div className="finding-header">
                                    <div className="finding-icon">{finding.icon}</div>
                                    <div className="finding-info">
                                        <div className="finding-title">{finding.title}</div>
                                        <div className="finding-location">
                                            📄 {finding.file}{finding.line > 0 ? `:${finding.line}` : ""}
                                        </div>
                                    </div>
                                    <span
                                        className="finding-severity-tag"
                                        style={{ background: severityColors[finding.severity] + "22", color: severityColors[finding.severity] }}
                                    >
                                        {finding.severity}
                                    </span>
                                </div>

                                {expandedFinding === i && (
                                    <div className="finding-details">
                                        <div className="finding-snippet">
                                            <code>{finding.snippet}</code>
                                        </div>
                                        <div className="finding-suggestion">
                                            <strong>💡 Fix:</strong> {finding.suggestion}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Re-scan button */}
                    {findings.length > 0 && (
                        <div style={{ padding: "12px", textAlign: "center" }}>
                            <button className="btn btn-small" onClick={runScan}>
                                🔄 Re-scan after fixes
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
