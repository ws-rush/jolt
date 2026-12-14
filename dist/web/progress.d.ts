import { type Animation } from '../core/playback.js';
import { NumericValue } from './value.js';
import type { FrameScheduler } from './scheduler.js';
/** A demand-driven observer of an existing clock, never an independent animation. */
export declare class ProgressNode extends NumericValue {
    private source;
    private off;
    private task;
    constructor(animation: Animation, scheduler: FrameScheduler, report: (error: unknown) => void, forget: () => void);
    get(): number;
    getVelocity(): number;
    get moving(): boolean;
    private refresh;
    protected demandChanged(): void;
    dispose(): void;
}
//# sourceMappingURL=progress.d.ts.map