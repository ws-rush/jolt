/** Platform execution is supplied by the native or browser scope adapter. */
export interface BehaviorScope {
    suspend(): void;
    resume(): void;
    dispose(): void;
}
export interface BehaviorHost<S extends BehaviorScope> {
    scope(): S;
    hidden(): boolean;
    visibility(callback: () => void): () => void;
    disposed?(): void;
}
export type BehaviorStatus = 'completed' | 'interrupted' | 'cancelled' | 'failed' | 'blocked';
export interface BehaviorResult {
    readonly status: BehaviorStatus;
    readonly error?: unknown;
}
export interface BehaviorRun {
    readonly id: number;
    readonly name: string;
    readonly finished: Promise<BehaviorResult>;
    cancel(): void;
}
export interface BehaviorContext<S extends BehaviorScope> {
    /** Private to this run; cancellation disposes it before the next run starts. */
    readonly scope: S;
    readonly id: number;
    readonly active: boolean;
    /** Check after an external await, before starting work or changing application state. */
    checkpoint(): void;
    /** Await work and check identity before continuing. False animation results cancel the run. */
    wait<T>(work: PromiseLike<T>): Promise<T>;
    /** Guard a callback that may arrive after interruption (e.g. a service response). */
    guard<A extends unknown[]>(callback: (...args: A) => void): (...args: A) => void;
}
export interface MotionBehavior<S extends BehaviorScope> {
    priority?: number;
    /** Evaluated on each request. Domain state stays in the application. */
    when?: () => boolean;
    /** Explicit exclusions, including higher-priority requests. Defaults to none. */
    blocks?: readonly string[];
    /** Equal-priority requests, including the same name, reject by default. */
    equal?: 'reject' | 'replace';
    run(context: BehaviorContext<S>): void | PromiseLike<unknown>;
}
export interface MotionBehaviorsOptions<N extends string> {
    /** Restart this declared rest behavior after success, cancellation or failure. No implicit resume. */
    rest?: N;
    /** Receive failure after cleanup. Throwing here does not strand another run. */
    onError?: (error: unknown, name: N) => void;
}
export interface MotionBehaviors<N extends string = string> {
    readonly current: N | undefined;
    readonly disposed: boolean;
    readonly paused: boolean;
    can(name: N): boolean;
    request(name: N): BehaviorRun;
    /** Cancel the active run and restore the declared rest behavior. */
    cancel(): void;
    pause(): void;
    play(): void;
    /** Cancel without restoration; later requests may start again. */
    stop(): void;
    dispose(): void;
}
/** One exclusive interaction lane; other coordinators and unrelated input remain independent. */
export declare function createMotionBehaviors<S extends BehaviorScope, const D extends Record<string, MotionBehavior<S>>>(definitions: D, options: MotionBehaviorsOptions<Extract<keyof D, string>>, host: BehaviorHost<S>): MotionBehaviors<Extract<keyof D, string>>;
//# sourceMappingURL=motion-behaviors.d.ts.map