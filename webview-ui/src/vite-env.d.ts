/// <reference types="vite/client" />

interface VsCodeApi {
    postMessage(message: any): void;
    getState(): any;
    setState(state: any): void;
}

declare function acquireVsCodeApi(): VsCodeApi;

interface Window {
    __GITAXIS_MODE__?: "sidebar" | "dashboard";
}
