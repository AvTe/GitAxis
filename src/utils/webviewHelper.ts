import * as vscode from "vscode";
import * as path from "path";
import * as fs from "fs";

export function getWebviewContent(
  webview: vscode.Webview,
  extensionUri: vscode.Uri,
  mode: "sidebar" | "dashboard"
): string {
  const webviewDistPath = vscode.Uri.joinPath(extensionUri, "webview-ui", "dist");
  const nonce = getNonce();

  // Build URIs for the JS and CSS assets
  const scriptUri = webview.asWebviewUri(
    vscode.Uri.joinPath(webviewDistPath, "assets", "index.js")
  );

  // Find CSS file in assets directory
  let cssLink = "";
  try {
    const assetsDir = vscode.Uri.joinPath(webviewDistPath, "assets");
    const files = fs.readdirSync(assetsDir.fsPath);
    const cssFile = files.find((f: string) => f.endsWith(".css"));
    if (cssFile) {
      const cssUri = webview.asWebviewUri(vscode.Uri.joinPath(assetsDir, cssFile));
      cssLink = `<link rel="stylesheet" href="${cssUri}">`;
    }
  } catch {
    // No CSS file found, may be inlined
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}' 'unsafe-inline'; img-src ${webview.cspSource} https:; font-src ${webview.cspSource}; connect-src https:;">
    <title>GitAxis</title>
    ${cssLink}
</head>
<body>
    <div id="root"></div>
    <script nonce="${nonce}">window.__GITAXIS_MODE__ = "${mode}";</script>
    <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
}

function getFallbackHTML(
  webview: vscode.Webview,
  extensionUri: vscode.Uri,
  mode: string
): string {
  const nonce = getNonce();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src ${webview.cspSource} https:; font-src ${webview.cspSource};">
  <title>GitAxis</title>
  <style>
    :root {
      --bg-primary: #0d1117;
      --bg-secondary: #161b22;
      --bg-tertiary: #21262d;
      --border: #30363d;
      --text-primary: #e6edf3;
      --text-secondary: #8b949e;
      --accent: #7c3aed;
      --accent-hover: #8b5cf6;
      --success: #3fb950;
      --warning: #d29922;
      --danger: #f85149;
      --blue: #58a6ff;
    }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg-primary);
      color: var(--text-primary);
      line-height: 1.5;
      overflow-x: hidden;
    }
    .container { padding: 16px; max-width: 100%; }

    /* Logo */
    .logo-section {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 0;
      margin-bottom: 16px;
      border-bottom: 1px solid var(--border);
    }
    .logo-icon {
      width: 28px;
      height: 28px;
      background: linear-gradient(135deg, var(--accent), #a855f7);
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 14px;
    }
    .logo-text { font-size: 16px; font-weight: 700; }
    .logo-badge {
      font-size: 10px;
      background: var(--accent);
      padding: 2px 6px;
      border-radius: 10px;
      margin-left: auto;
    }

    /* Login Screen */
    .login-screen {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 300px;
      text-align: center;
      gap: 20px;
    }
    .login-icon {
      width: 64px;
      height: 64px;
      background: linear-gradient(135deg, var(--accent), #a855f7);
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
    }
    .login-title { font-size: 20px; font-weight: 700; }
    .login-desc {
      color: var(--text-secondary);
      font-size: 13px;
      max-width: 240px;
    }
    .btn-login {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 24px;
      background: var(--accent);
      color: #fff;
      border: none;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    .btn-login:hover {
      background: var(--accent-hover);
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(124, 58, 237, 0.4);
    }

    /* Nav Tabs */
    .nav-tabs {
      display: flex;
      gap: 2px;
      background: var(--bg-secondary);
      border-radius: 8px;
      padding: 3px;
      margin-bottom: 16px;
    }
    .nav-tab {
      flex: 1;
      padding: 6px 8px;
      background: none;
      border: none;
      color: var(--text-secondary);
      font-size: 11px;
      font-weight: 500;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s;
      text-align: center;
    }
    .nav-tab.active {
      background: var(--bg-tertiary);
      color: var(--text-primary);
    }
    .nav-tab:hover { color: var(--text-primary); }

    /* Section */
    .section { margin-bottom: 16px; }
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }
    .section-title {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--text-secondary);
    }
    .section-count {
      font-size: 11px;
      background: var(--bg-tertiary);
      padding: 2px 8px;
      border-radius: 10px;
      color: var(--text-secondary);
    }

    /* Branch Badge */
    .branch-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      background: var(--bg-secondary);
      border: 1px solid var(--border);
      border-radius: 6px;
      font-size: 12px;
      font-weight: 500;
      margin-bottom: 12px;
      width: 100%;
    }
    .branch-icon { color: var(--success); }

    /* File List */
    .file-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 6px;
      cursor: pointer;
      transition: background 0.15s;
      font-size: 12px;
    }
    .file-item:hover { background: var(--bg-secondary); }
    .file-status {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .file-status.modified { background: var(--warning); }
    .file-status.added { background: var(--success); }
    .file-status.deleted { background: var(--danger); }
    .file-status.untracked { background: var(--blue); }
    .file-name {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .file-badge {
      font-size: 10px;
      padding: 1px 6px;
      border-radius: 4px;
      font-weight: 500;
    }
    .file-badge.staged { background: rgba(63, 185, 80, 0.15); color: var(--success); }
    .file-badge.sensitive { background: rgba(248, 81, 73, 0.15); color: var(--danger); }

    /* Commit Input */
    .commit-section {
      padding: 12px;
      background: var(--bg-secondary);
      border: 1px solid var(--border);
      border-radius: 8px;
    }
    .commit-input {
      width: 100%;
      padding: 8px 10px;
      background: var(--bg-primary);
      border: 1px solid var(--border);
      border-radius: 6px;
      color: var(--text-primary);
      font-size: 12px;
      font-family: inherit;
      resize: vertical;
      min-height: 60px;
    }
    .commit-input::placeholder { color: var(--text-secondary); }
    .commit-input:focus { outline: none; border-color: var(--accent); }

    .commit-actions {
      display: flex;
      gap: 8px;
      margin-top: 8px;
    }
    .btn {
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      border: 1px solid var(--border);
      background: var(--bg-tertiary);
      color: var(--text-primary);
      transition: all 0.15s;
    }
    .btn:hover { background: var(--border); }
    .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
      color: #fff;
    }
    .btn-primary:hover { background: var(--accent-hover); }
    .btn-ai {
      background: linear-gradient(135deg, #7c3aed, #a855f7);
      border: none;
      color: #fff;
    }
    .btn-ai:hover { opacity: 0.9; }

    .btn-full { flex: 1; text-align: center; }

    /* Commit Log */
    .commit-item {
      display: flex;
      gap: 10px;
      padding: 8px;
      border-radius: 6px;
      transition: background 0.15s;
    }
    .commit-item:hover { background: var(--bg-secondary); }
    .commit-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--accent);
      margin-top: 6px;
      flex-shrink: 0;
    }
    .commit-info { flex: 1; min-width: 0; }
    .commit-msg {
      font-size: 12px;
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .commit-meta {
      font-size: 11px;
      color: var(--text-secondary);
      margin-top: 2px;
    }
    .commit-hash {
      font-family: 'SF Mono', Monaco, Consolas, monospace;
      font-size: 11px;
      color: var(--blue);
    }

    /* Loading */
    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      padding: 40px;
      color: var(--text-secondary);
    }
    .spinner {
      width: 24px;
      height: 24px;
      border: 2px solid var(--border);
      border-top-color: var(--accent);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* Status Bar */
    .status-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      background: var(--bg-secondary);
      border: 1px solid var(--border);
      border-radius: 6px;
      font-size: 11px;
      color: var(--text-secondary);
      margin-bottom: 12px;
    }
    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--success);
    }

    /* Push Progress */
    .progress-bar {
      width: 100%;
      height: 3px;
      background: var(--bg-tertiary);
      border-radius: 2px;
      overflow: hidden;
      margin-top: 8px;
    }
    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--accent), #a855f7);
      border-radius: 2px;
      transition: width 0.3s ease;
      width: 0%;
    }

    /* Empty State */
    .empty-state {
      text-align: center;
      padding: 24px;
      color: var(--text-secondary);
      font-size: 12px;
    }
    .empty-icon { font-size: 24px; margin-bottom: 8px; }
  </style>
</head>
<body>
  <div class="container" id="app">
    <div class="logo-section">
      <div class="logo-icon">G</div>
      <span class="logo-text">GitAxis</span>
      <span class="logo-badge">beta</span>
    </div>

    <div id="content">
      <div class="loading">
        <div class="spinner"></div>
        <div>Initializing GitAxis...</div>
      </div>
    </div>
  </div>

  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const contentEl = document.getElementById('content');
    let state = { loggedIn: false, user: null, isGitRepo: false, currentBranch: '',
      changes: [], commits: [], branches: [], repos: [], activeTab: 'changes',
      commitMessage: '', pushProgress: null };

    function render() {
      if (!state.loggedIn) {
        renderLogin();
      } else if (!state.isGitRepo) {
        renderNoRepo();
      } else {
        renderMain();
      }
    }

    function renderLogin() {
      contentEl.innerHTML = \`
        <div class="login-screen">
          <div class="login-icon">🔐</div>
          <div class="login-title">Welcome to GitAxis</div>
          <div class="login-desc">Connect your GitHub account to unlock the full power of GitAxis.</div>
          <button class="btn-login" onclick="doLogin()">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
            Login with GitHub
          </button>
        </div>\`;
    }

    function renderNoRepo() {
      contentEl.innerHTML = \`
        <div class="status-bar">
          <img src="\${state.user?.avatarUrl || ''}" width="16" height="16" style="border-radius:50%">
          <span>\${state.user?.login || 'User'}</span>
        </div>
        <div class="empty-state">
          <div class="empty-icon">📁</div>
          <div>No Git repository detected.</div>
          <div style="margin-top:8px;font-size:11px">Open a folder with a Git repo to get started.</div>
        </div>\`;
    }

    function renderMain() {
      const tabs = ['changes','commits','branches'];
      contentEl.innerHTML = \`
        <div class="status-bar">
          <div class="status-dot"></div>
          <span>\${state.user?.login || ''}</span>
          <span style="margin-left:auto;color:var(--blue)">\${state.currentBranch}</span>
        </div>

        <div class="branch-badge">
          <span class="branch-icon">🌿</span>
          <span>\${state.currentBranch || 'No branch'}</span>
        </div>

        <div class="nav-tabs">
          \${tabs.map(t => \`<button class="nav-tab \${state.activeTab===t?'active':''}" onclick="setTab('\${t}')">\${t.charAt(0).toUpperCase()+t.slice(1)}</button>\`).join('')}
        </div>

        <div id="tab-content"></div>
      \`;

      const tabContent = document.getElementById('tab-content');
      if (state.activeTab === 'changes') renderChangesTab(tabContent);
      else if (state.activeTab === 'commits') renderCommitsTab(tabContent);
      else if (state.activeTab === 'branches') renderBranchesTab(tabContent);
    }

    function renderChangesTab(el) {
      const staged = state.changes.filter(f => f.staged);
      const unstaged = state.changes.filter(f => !f.staged);

      el.innerHTML = \`
        <div class="commit-section" style="margin-bottom:12px">
          <textarea class="commit-input" placeholder="Write a commit message..." id="commitMsg">\${state.commitMessage}</textarea>
          <div class="commit-actions">
            <button class="btn btn-ai btn-full" onclick="aiSuggest()">✨ AI Suggest</button>
            <button class="btn btn-primary btn-full" onclick="doCommit()">Commit</button>
          </div>
          <div class="commit-actions" style="margin-top:4px">
            <button class="btn btn-full" onclick="doPush()">🚀 Push</button>
            <button class="btn btn-full" onclick="doPull()">⬇ Pull</button>
          </div>
          \${state.pushProgress ? \`<div class="progress-bar"><div class="progress-fill" style="width:\${state.pushProgress}%"></div></div>\` : ''}
        </div>

        \${staged.length > 0 ? \`
          <div class="section">
            <div class="section-header">
              <span class="section-title">Staged</span>
              <span class="section-count">\${staged.length}</span>
            </div>
            \${staged.map(f => fileItem(f)).join('')}
          </div>\` : ''}

        <div class="section">
          <div class="section-header">
            <span class="section-title">Changes</span>
            <span class="section-count">\${unstaged.length}</span>
          </div>
          \${unstaged.length === 0 ? '<div class="empty-state"><div class="empty-icon">✅</div>No changes</div>' :
            \`<div style="margin-bottom:8px"><button class="btn" onclick="stageAll()" style="width:100%;text-align:center">Stage All</button></div>\` +
            unstaged.map(f => fileItem(f)).join('')}
        </div>\`;

      const msgEl = document.getElementById('commitMsg');
      if (msgEl) msgEl.addEventListener('input', e => { state.commitMessage = e.target.value; });
    }

    function renderCommitsTab(el) {
      el.innerHTML = \`
        <div class="section">
          <div class="section-header">
            <span class="section-title">Recent Commits</span>
            <span class="section-count">\${state.commits.length}</span>
          </div>
          \${state.commits.length === 0 ? '<div class="empty-state">No commits yet</div>' :
            state.commits.map(c => \`
              <div class="commit-item">
                <div class="commit-dot"></div>
                <div class="commit-info">
                  <div class="commit-msg">\${escHtml(c.message)}</div>
                  <div class="commit-meta">\${c.author} · \${timeAgo(c.date)} <span class="commit-hash">\${c.hash.substring(0,7)}</span></div>
                </div>
              </div>\`).join('')}
        </div>\`;
    }

    function renderBranchesTab(el) {
      el.innerHTML = \`
        <div class="section">
          <div class="section-header">
            <span class="section-title">Branches</span>
            <span class="section-count">\${state.branches.length}</span>
          </div>
          <div style="margin-bottom:8px;display:flex;gap:4px">
            <input type="text" id="newBranchName" placeholder="New branch name..." class="commit-input" style="min-height:32px;flex:1">
            <button class="btn btn-primary" onclick="createBranch()">Create</button>
          </div>
          \${state.branches.map(b => \`
            <div class="file-item" onclick="checkoutBranch('\${b.name}')">
              <span class="branch-icon">\${b.current ? '●' : '○'}</span>
              <span class="file-name" style="\${b.current?'font-weight:600':''}">\${b.name}</span>
              \${b.current ? '<span class="file-badge staged">current</span>' : ''}
            </div>\`).join('')}
        </div>\`;
    }

    function fileItem(f) {
      return \`<div class="file-item" onclick="toggleStage('\${f.path}', \${f.staged})">
        <div class="file-status \${f.status}"></div>
        <span class="file-name">\${f.path}</span>
        \${f.staged ? '<span class="file-badge staged">staged</span>' : ''}
        \${f.isSensitive ? '<span class="file-badge sensitive">⚠ sensitive</span>' : ''}
      </div>\`;
    }

    // Actions
    function doLogin() { vscode.postMessage({ type: 'auth:login' }); }
    function setTab(tab) { state.activeTab = tab; render(); }
    function stageAll() { vscode.postMessage({ type: 'git:stageAll' }); }
    function toggleStage(path, isStaged) {
      vscode.postMessage({ type: isStaged ? 'git:unstage' : 'git:stage', data: { files: [path] } });
    }
    function doCommit() {
      const msg = state.commitMessage.trim();
      if (!msg) return;
      vscode.postMessage({ type: 'git:commit', data: { message: msg } });
      state.commitMessage = '';
    }
    function doPush() { vscode.postMessage({ type: 'git:push', data: {} }); }
    function doPull() { vscode.postMessage({ type: 'git:pull', data: {} }); }
    function aiSuggest() { vscode.postMessage({ type: 'ai:suggestCommit' }); }
    function createBranch() {
      const el = document.getElementById('newBranchName');
      if (el && el.value.trim()) {
        vscode.postMessage({ type: 'branch:create', data: { name: el.value.trim() } });
        el.value = '';
      }
    }
    function checkoutBranch(name) {
      vscode.postMessage({ type: 'branch:checkout', data: { name } });
    }

    // Helpers
    function escHtml(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
    function timeAgo(d) {
      const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
      if (s < 60) return s + 's ago';
      if (s < 3600) return Math.floor(s/60) + 'm ago';
      if (s < 86400) return Math.floor(s/3600) + 'h ago';
      return Math.floor(s/86400) + 'd ago';
    }

    // Message handler
    window.addEventListener('message', e => {
      const { type, data } = e.data;
      switch(type) {
        case 'init':
          state = { ...state, ...data };
          render();
          break;
        case 'auth:status':
          state.loggedIn = data.loggedIn;
          render();
          break;
        case 'changes:list':
          state.changes = data || [];
          render();
          break;
        case 'commits:list':
          state.commits = data || [];
          if (state.activeTab === 'commits') render();
          break;
        case 'branches:list':
          state.branches = data || [];
          if (state.activeTab === 'branches') render();
          break;
        case 'branch:current':
          state.currentBranch = data.name;
          render();
          break;
        case 'repos:list':
          state.repos = data || [];
          break;
        case 'ai:commitSuggestion':
          state.commitMessage = data.type + ': ' + data.message;
          if (data.warnings?.length) {
            data.warnings.forEach(w => {
              vscode.postMessage({ type: 'showWarning', data: { message: w } });
            });
          }
          render();
          break;
        case 'commit:success':
          state.commitMessage = '';
          render();
          break;
        case 'push:progress':
          state.pushProgress = data.progress;
          render();
          break;
        case 'push:success':
          state.pushProgress = null;
          render();
          break;
        case 'error':
          console.error('[GitAxis]', data.message);
          break;
      }
    });

    render();
  </script>
</body>
</html>`;
}

function getNonce(): string {
  let text = "";
  const possible = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
