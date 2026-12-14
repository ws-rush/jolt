import { type View, type ScrollView } from '@nativescript/core';
import { ReplayClock } from './clock.js';
import { type ReplayAdapter, type ReplayReport } from './replay.js';
import { type InteractionTrace, type TraceInput, type TraceMotion, type TraceState, type TraceMetadata, type TraceRecorder } from './trace.js';
export { ReplayClock };
export { nativeScrollHandoffTraceGraph } from './scroll-handoff-native.js';
export { observeScrollHandoffInputs } from './handoff-recorder.js';
export declare const traceNow: () => number;
export declare const traceSettings: () => {
    timeScale: number;
    reducedMotion: boolean;
};
export declare function traceMetadata(): TraceMetadata;
/** Opt-in Core pan/environment capture. Pointer numbers are contact slots, never native handles. */
export declare function observeTraceInputs(view: View, id: string, recorder: Pick<TraceRecorder, 'input'>, options?: {
    pan?: boolean;
    layout?: boolean;
    lifecycle?: boolean;
    keyboard?: boolean;
    scroll?: ScrollView;
}): () => void;
/** Same boundary as the native CI probe: no iOS model-layer fallback. */
export declare function nativeTracePosition(view: View, axis: 'x' | 'y'): number;
/** Dispatch normalized graph input, explicitly bypassing the OS recognizer. */
export declare function replayPan(view: View, event: Extract<TraceInput, {
    type: 'gesture';
}>): void;
export interface MotionTraceGraph extends ReplayAdapter {
    /** Engine state for checkpoints recorded before handing them to native presentation probes. */
    engineState(id: string): TraceState;
}
/** Reference graph for interrupted springs and cancelled single-pointer drags. */
export declare function motionTraceGraph(motions: readonly TraceMotion[], viewFor: (id: string) => View, options?: {
    native?: boolean;
    /** Application-specific scroll/layout/keyboard routing. Unsupported events must throw. */
    environment?: (event: TraceInput, graph: MotionTraceGraph) => void;
}): MotionTraceGraph;
/** Run in an isolated fixture. Installs the test driver temporarily and always restores it. */
export declare function replayWithDriver(value: InteractionTrace | string, create: (trace: InteractionTrace, random: () => number) => ReplayAdapter, options?: {
    native?: boolean;
    signal?: {
        readonly aborted: boolean;
    };
    present?: () => Promise<void>;
}): Promise<ReplayReport>;
//# sourceMappingURL=native.d.ts.map