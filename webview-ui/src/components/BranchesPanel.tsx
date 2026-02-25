import { useState } from "react";

interface BranchesPanelProps {
    branches: any[];
    currentBranch: string;
    onCreateBranch: (name: string) => void;
    onCheckout: (name: string) => void;
    onDeleteBranch: (name: string) => void;
}

export default function BranchesPanel({
    branches, currentBranch, onCreateBranch, onCheckout, onDeleteBranch,
}: BranchesPanelProps) {
    const [newBranchName, setNewBranchName] = useState("");

    const handleCreate = () => {
        if (newBranchName.trim()) {
            onCreateBranch(newBranchName.trim());
            setNewBranchName("");
        }
    };

    return (
        <div className="section animate-fade-in">
            <div className="section-header">
                <span className="section-title">Branches</span>
                <span className="section-count">{branches.length}</span>
            </div>

            {/* Create Branch */}
            <div className="input-group">
                <input
                    type="text"
                    className="branch-create-input"
                    placeholder="New branch name..."
                    value={newBranchName}
                    onChange={(e) => setNewBranchName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                />
                <button className="btn btn-primary btn-sm" onClick={handleCreate}>
                    Create
                </button>
            </div>

            {/* Branch List */}
            {branches.map((b, i) => (
                <div
                    key={b.name}
                    className={`branch-item ${b.current ? "current" : ""} animate-slide-in`}
                    style={{ animationDelay: `${i * 30}ms` }}
                    onClick={() => !b.current && onCheckout(b.name)}
                >
                    <span className="branch-item-icon">{b.current ? "●" : "○"}</span>
                    <span className="branch-item-name">{b.name}</span>
                    {b.current && <span className="badge badge-current">current</span>}
                    {!b.current && (
                        <button
                            className="btn btn-danger btn-sm"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDeleteBranch(b.name);
                            }}
                            style={{ padding: "2px 6px", fontSize: 10 }}
                        >
                            ✕
                        </button>
                    )}
                </div>
            ))}

            {branches.length === 0 && (
                <div className="empty-state">
                    <div className="empty-icon">🌿</div>
                    <div className="empty-title">No branches found</div>
                </div>
            )}
        </div>
    );
}
