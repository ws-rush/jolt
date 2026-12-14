import type { Frame, Segment } from './curve.js';
/** The rest of a segment from `elapsed`, as keyframes and a transition for the engine. */
export declare function remainder(segment: Segment, curve: Record<string, unknown>, elapsed: number, current: Frame, speed: number, timeScale: number): [Frame[], Record<string, unknown>];
//# sourceMappingURL=remainder.d.ts.map