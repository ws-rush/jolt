import type { ScalarOperations } from '../core/scalar.js';
import { type SpringParams } from '../core/spring.js';
import { NumericValue, type WebReadableValue } from './value.js';
import type { FrameScheduler } from './scheduler.js';
export interface WebSpringOptions extends SpringParams {
    initial?: number;
    restDelta?: number;
    restSpeed?: number;
}
export interface WebSpringValue extends WebReadableValue {
    readonly moving: boolean;
    readonly paused: boolean;
    pause(): void;
    play(): void;
    /** Hold the current position with zero velocity until play(). */
    stop(): void;
    /** Settle immediately at the input's current value. */
    jump(): void;
}
export declare class SpringValueNode extends NumericValue {
    private readonly source;
    private readonly settings;
    private readonly physics;
    private readonly delta;
    private readonly restSpeed;
    private destination;
    private trajectory?;
    private epoch;
    private rate;
    private held;
    private active;
    private unsubscribe;
    private unobserveVisibility;
    private task;
    constructor(scheduler: FrameScheduler, source: NumericValue, options: WebSpringOptions, settings: () => {
        reduced: boolean;
        timeScale: number;
    }, report: (error: unknown) => void, forget: () => void);
    get moving(): boolean;
    get depth(): number;
    get paused(): boolean;
    private springSample;
    get(): number;
    getVelocity(): number;
    private advance;
    private retarget;
    preferenceChanged(): void;
    pause(): void;
    play(): void;
    stop(): void;
    jump(): void;
    dispose(): void;
    springHandle(): Omit<WebSpringValue, 'to' | keyof ScalarOperations<WebReadableValue>>;
}
//# sourceMappingURL=spring-value.d.ts.map