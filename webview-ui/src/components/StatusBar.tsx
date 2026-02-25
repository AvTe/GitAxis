interface StatusBarProps {
    user: any;
    currentBranch: string;
    isGitRepo: boolean;
}

export default function StatusBar({ user, currentBranch, isGitRepo }: StatusBarProps) {
    return (
        <div className="status-bar">
            <div className="status-dot" />
            {user?.avatarUrl && (
                <img className="status-avatar" src={user.avatarUrl} alt={user.login} />
            )}
            <span>{user?.login || "Connected"}</span>
            {isGitRepo && currentBranch && (
                <div className="status-branch">
                    <span>⎇</span>
                    <span>{currentBranch}</span>
                </div>
            )}
        </div>
    );
}
