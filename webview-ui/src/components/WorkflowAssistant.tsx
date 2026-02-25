import { useEffect, useState } from "react";
import vscode from "../vscodeApi";

interface WorkflowAction {
    id: string;
    icon: string;
    title: string;
    description: string;
    priority: "high" | "medium" | "low";
    action: string;
    actionData?: any;
    category: "git" | "review" | "security" | "workflow";
}

interface Strategy {
    icon: string;
    title: string;
    description: string;
    commands: string[];
    reasoning: string;
}

export default function WorkflowAssistant() {
    const [actions, setActions] = useState<WorkflowAction[]>([]);
    const [strategies, setStrategies] = useState<Strategy[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeView, setActiveView] = useState<"assistant" | "strategy">("assistant");
    const [expandedStrategy, setExpandedStrategy] = useState<number | null>(null);

    useEffect(() => {
        vscode.postMessage({ type: "ai:workflowSuggestions" });
        vscode.postMessage({ type: "ai:gitStrategy" });

        const handler = (event: MessageEvent) => {
            const { type, data } = event.data;
            if (type === "workflow:suggestions") {
                setActions(data);
                setLoading(false);
            }
            if (type === "strategy:suggestions") {
                setStrategies(data);
            }
        };
        window.addEventListener("message", handler);
        return () => window.removeEventListener("message", handler);
    }, []);

    const handleAction = (action: WorkflowAction) => {
        if (!action.action) return;
        if (action.action.startsWith("nav:")) {
            // Navigation action - switch tab
            const tab = action.action.replace("nav:", "");
            vscode.postMessage({ type: "nav:switchTab", data: { tab } });
        } else {
            vscode.postMessage({ type: action.action, data: action.actionData || {} });
        }
    };

    const refresh = () => {
        setLoading(true);
        vscode.postMessage({ type: "ai:workflowSuggestions" });
        vscode.postMessage({ type: "ai:gitStrategy" });
    };

    const priorityColors: Record<string, string> = {
        high: "#ff6b6b",
        medium: "#ffd93d",
        low: "#6bcb77",
    };

    const categoryLabels: Record<string, string> = {
        git: "Git",
        review: "Review",
        security: "Security",
        workflow: "Workflow",
    };

    return (
        <div className="workflow-panel">
            {/* Sub-Navigation */}
            <div className="workflow-tabs">
                <button
                    className={`workflow-tab ${activeView === "assistant" ? "active" : ""}`}
                    onClick={() => setActiveView("assistant")}
                >
                    🤖 Assistant
                </button>
                <button
                    className={`workflow-tab ${activeView === "strategy" ? "active" : ""}`}
                    onClick={() => setActiveView("strategy")}
                >
                    🧭 Strategy
                </button>
                <button className="workflow-tab-refresh" onClick={refresh} title="Refresh">↻</button>
            </div>

            {/* Smart Workflow Assistant */}
            {activeView === "assistant" && (
                <div className="workflow-assistant">
                    <div className="workflow-header">
                        <span className="workflow-header-icon">🤖</span>
                        <div>
                            <div className="workflow-header-title">Smart Assistant</div>
                            <div className="workflow-header-desc">Suggested next actions based on your current state</div>
                        </div>
                    </div>

                    {loading ? (
                        <div className="loading">
                            <div className="spinner" />
                            <span className="loading-text">Analyzing workflow...</span>
                        </div>
                    ) : (
                        <div className="workflow-actions">
                            {actions.map((action) => (
                                <div
                                    key={action.id}
                                    className={`workflow-action-card priority-${action.priority}`}
                                    onClick={() => handleAction(action)}
                                    style={{ cursor: action.action ? "pointer" : "default" }}
                                >
                                    <div className="wf-action-icon">{action.icon}</div>
                                    <div className="wf-action-content">
                                        <div className="wf-action-title">{action.title}</div>
                                        <div className="wf-action-desc">{action.description}</div>
                                    </div>
                                    <div className="wf-action-meta">
                                        <span
                                            className="wf-priority-badge"
                                            style={{ backgroundColor: priorityColors[action.priority] + "22", color: priorityColors[action.priority] }}
                                        >
                                            {action.priority}
                                        </span>
                                        <span className="wf-category-badge">{categoryLabels[action.category]}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Git Strategy Suggestions */}
            {activeView === "strategy" && (
                <div className="strategy-panel">
                    <div className="workflow-header">
                        <span className="workflow-header-icon">🧭</span>
                        <div>
                            <div className="workflow-header-title">Git Strategy</div>
                            <div className="workflow-header-desc">Recommended workflow & branching strategies</div>
                        </div>
                    </div>

                    {strategies.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-icon">✨</div>
                            <div className="empty-title">No suggestions</div>
                            <div className="empty-desc">Your workflow looks great!</div>
                        </div>
                    ) : (
                        <div className="strategy-list">
                            {strategies.map((s, i) => (
                                <div key={i} className="strategy-card" onClick={() => setExpandedStrategy(expandedStrategy === i ? null : i)}>
                                    <div className="strategy-card-header">
                                        <span className="strategy-icon">{s.icon}</span>
                                        <div className="strategy-card-info">
                                            <div className="strategy-title">{s.title}</div>
                                            <div className="strategy-desc">{s.description}</div>
                                        </div>
                                        <span className="strategy-chevron">{expandedStrategy === i ? "▾" : "▸"}</span>
                                    </div>

                                    {expandedStrategy === i && (
                                        <div className="strategy-details">
                                            <div className="strategy-reasoning">
                                                <strong>💡 Why?</strong> {s.reasoning}
                                            </div>
                                            <div className="strategy-commands">
                                                <strong>Commands:</strong>
                                                {s.commands.map((cmd, j) => (
                                                    <code key={j} className="strategy-command">{cmd}</code>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
