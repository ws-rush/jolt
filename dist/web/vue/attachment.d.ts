/** Observe real insertion/removal, including a known detached tree or shadow root.
 * No frame polling or timeout can establish that a Vue/Suspense branch is live. */
export declare function observeConnection(element: HTMLElement, change: (connected: boolean) => void): {
    refresh: () => void;
    dispose(): void;
};
//# sourceMappingURL=attachment.d.ts.map