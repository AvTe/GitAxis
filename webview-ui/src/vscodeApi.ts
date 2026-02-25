// Shared VS Code API singleton — acquireVsCodeApi() can only be called ONCE
const vscode =
    typeof acquireVsCodeApi === "function"
        ? acquireVsCodeApi()
        : { postMessage: (msg: any) => console.log("vscode.postMessage", msg), getState: () => null, setState: () => { } };

export default vscode;
