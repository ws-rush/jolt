import type { ReplayAdapter } from './replay.js';
import { type TraceInput, type TraceMotion } from './trace.js';
export interface HandoffIds {
    sheet: string;
    scroll: string;
}
export declare const handoffIds: HandoffIds;
/** Both entries describe bounded y positions; no free-running spring is part of this adapter. */
export declare function handoffMotions(motions: readonly TraceMotion[], ids?: HandoffIds): {
    sheet: TraceMotion;
    scroll: TraceMotion;
};
/** Normalize cumulative contact positions once; membership changes rebase without a delta. */
export declare function handoffInput(send: (phase: number, delta: number, velocity: number) => void): {
    readonly contact: boolean;
    gesture(event: Extract<TraceInput, {
        type: 'gesture';
    }>): void;
    lifecycle(state: string): void;
};
/** Independent headless contract: scroll to its top before pulling the sheet down;
 * expand the sheet before scrolling content up. Native replay exercises the production policy.
 */
export declare function scrollHandoffTraceGraph(motions: readonly TraceMotion[], ids?: HandoffIds): ReplayAdapter;
//# sourceMappingURL=scroll-handoff.d.ts.map