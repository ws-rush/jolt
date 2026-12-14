/** Boundary timers use the context clock and suspend while the document is hidden. */
export declare class ContextTimers {
    private readonly view;
    private readonly now;
    private readonly hidden;
    private entries;
    constructor(view: Window, now: () => number, hidden: () => boolean);
    get size(): number;
    after(ms: number, callback: () => void): () => void;
    private schedule;
    visibilityChanged(): void;
    dispose(): void;
}
//# sourceMappingURL=timers.d.ts.map