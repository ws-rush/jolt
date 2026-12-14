/** Internal phased frame task. Returning true retains demand for another frame. */
export interface FrameTask {
    read?(time: number): void;
    update?(time: number): boolean | void;
    write?(time: number): void;
}
export interface FrameHost {
    now(): number;
    request(callback: (time: number) => void): number;
    cancel(id: number): void;
    error(error: unknown): void;
}
/** One clock per context. Hidden time is excluded; no fixed refresh-rate step. */
export declare class FrameScheduler {
    private readonly host;
    private tasks;
    private frame?;
    private hiddenAt?;
    private offset;
    private ended;
    private visibilityListeners;
    frames: number;
    constructor(host: FrameHost);
    now(): number;
    get pending(): boolean;
    get size(): number;
    get suspended(): boolean;
    observeVisibility(listener: () => void): () => void;
    add(task: FrameTask): void;
    remove(task: FrameTask): void;
    hidden(hidden: boolean): void;
    private cancelIdle;
    private schedule;
    private flush;
    dispose(): void;
}
//# sourceMappingURL=scheduler.d.ts.map