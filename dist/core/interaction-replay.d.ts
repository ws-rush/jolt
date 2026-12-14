import { type InteractionTrace, type TraceInput, type TraceState } from './interaction-trace.js';
export interface ReplayAdapter {
    input(event: TraceInput): void | Promise<void>;
    read(id: string): TraceState;
    dispose(): void | Promise<void>;
    /** Owned subscriptions/handles remaining after dispose; must be zero. */
    resources(): number;
}
export interface ReplayObservation {
    at: number;
    id: string;
    expected: TraceState;
    observed: TraceState;
    positionError: number;
    velocityError: number;
    passed: boolean;
}
export interface ReplayReport {
    passed: boolean;
    observations: ReplayObservation[];
    errors: string[];
    remainingResources: number;
    trace: InteractionTrace;
    /** A compact expected/observed SVG, useful as a failure artifact. */
    plot: string;
}
export interface ReplayOptions {
    advanceTo(at: number): void | Promise<void>;
    /** Construct fresh state for each replay. Include the supplied seed in random effects. */
    create(trace: InteractionTrace, random: () => number): ReplayAdapter;
    signal?: {
        readonly aborted: boolean;
    };
}
/** Ordered replay at original timestamps. A 250 ms gap advances once, never fifteen fake frames. */
export declare function replayInteraction(value: InteractionTrace | string, options: ReplayOptions): Promise<ReplayReport>;
/** IDs are validated by parseTrace; plotted values must be finite before entering SVG. */
export declare function replayPlot(samples: readonly ReplayObservation[]): string;
//# sourceMappingURL=interaction-replay.d.ts.map