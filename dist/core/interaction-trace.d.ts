/** Numeric, opt-in development traces. No views, text, images or native handles. */
export interface TraceMetadata {
    platform: 'ios' | 'android' | 'web' | 'test';
    os: string;
    model: string;
    refreshRate: number;
    density: number;
    width: number;
    height: number;
}
export interface TraceMotion {
    id: string;
    kind: 'spring' | 'drag';
    axis: 'x' | 'y';
    initial: number;
    stiffness: number;
    damping: number;
    mass: number;
    min: number;
    max: number;
    snap: number[];
}
export type TraceInput = {
    type: 'target';
    id: string;
    value: number;
} | {
    type: 'gesture';
    id: string;
    phase: 'begin' | 'move' | 'end' | 'cancel';
    x: number;
    y: number;
    velocityX: number;
    velocityY: number;
    pointers: number[];
} | {
    type: 'layout';
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
} | {
    type: 'scroll';
    id: string;
    offset: number;
} | {
    type: 'keyboard';
    inset: number;
} | {
    type: 'lifecycle';
    state: 'suspend' | 'resume' | 'unload' | 'load';
};
export interface TraceState {
    position: number;
    velocity: number;
    settled: boolean;
}
export interface TraceTolerance {
    position: number;
    velocity: number;
}
export type TraceEntry = {
    at: number;
    input: TraceInput;
} | {
    at: number;
    id: string;
    expected: TraceState;
    tolerance: TraceTolerance;
};
export interface InteractionTrace {
    version: 1;
    seed: number;
    settings: {
        timeScale: number;
        reducedMotion: boolean;
    };
    metadata: TraceMetadata;
    motions: TraceMotion[];
    entries: TraceEntry[];
}
/** Strictly validates and copies a v1 trace. Unknown fields fail instead of leaking content. */
export declare function parseTrace(value: string | unknown): InteractionTrace;
export interface TraceRecorder {
    input(event: TraceInput): void;
    checkpoint(id: string, value: TraceState, tolerance?: TraceTolerance): void;
    stop(): InteractionTrace;
    readonly size: number;
}
/** Caller supplies a monotonic clock and explicitly chooses which semantic inputs to record. */
export declare function recordInteraction(options: {
    now: () => number;
    metadata: TraceMetadata;
    motions: TraceMotion[];
    seed: number;
    settings: InteractionTrace['settings'];
}): TraceRecorder;
/** A local PRNG: replay never changes Math.random or the application's global seed. */
export declare function traceRandom(seed: number): () => number;
//# sourceMappingURL=interaction-trace.d.ts.map