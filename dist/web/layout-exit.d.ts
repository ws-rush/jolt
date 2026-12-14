/** Hook only the affected parent/children, for one layout pass. Never patches global DOM prototypes. */
export declare function watchDOMRemovals(container: HTMLElement, capture: (element: HTMLElement) => void): () => void;
export interface DOMExitCopy {
    element: HTMLElement;
    pixels: number;
    dispose(): void;
}
export declare function captureDOMExit(source: HTMLElement, remaining: number): DOMExitCopy | undefined;
//# sourceMappingURL=layout-exit.d.ts.map