export default function LoginScreen({ onLogin }: { onLogin: () => void }) {
    return (
        <div className="login-screen animate-fade-in">
            <div className="login-icon-wrapper">
                <div className="login-icon">🔐</div>
            </div>
            <div className="login-title">Welcome to GitAxis</div>
            <div className="login-desc">
                Your advanced Git & GitHub command center. Connect your account to unlock
                powerful version control features.
            </div>
            <button className="btn-github-login" onClick={onLogin}>
                <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
                </svg>
                Login with GitHub
            </button>
            <div className="login-features">
                <div className="login-feature">
                    <span className="login-feature-icon">✦</span> AI-powered commit suggestions
                </div>
                <div className="login-feature">
                    <span className="login-feature-icon">✦</span> Full repo & PR management
                </div>
                <div className="login-feature">
                    <span className="login-feature-icon">✦</span> Branch visualization & control
                </div>
                <div className="login-feature">
                    <span className="login-feature-icon">✦</span> Security scanning on push
                </div>
            </div>
        </div>
    );
}
