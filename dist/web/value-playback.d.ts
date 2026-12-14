import { type Track, type CompilationSettings } from '../core/track.js';
import { type Transition, type SpringName } from '../core/transition.js';
export type WebValueAnimationOptions = Transition & {
    layer?: string;
};
export declare function valuePlan(options?: WebValueAnimationOptions | SpringName): {
    type?: "tween";
    duration?: number;
    ease?: import("../core/easing.js").Easing | readonly import("../core/easing.js").Easing[];
    times?: readonly number[];
    easeTrack?: boolean;
    delay?: number;
    repeat?: number;
    repeatType?: "loop" | "reverse";
    repeatDelay?: number | import("../core/transition.js").RepeatDelayRange;
    layer?: string;
} | {
    type?: "spring";
    stiffness?: number;
    damping?: number;
    mass?: number;
    bounce?: number;
    duration?: number;
    velocity?: number;
    delay?: number;
    repeat?: number;
    repeatType?: "loop" | "reverse";
    repeatDelay?: number | import("../core/transition.js").RepeatDelayRange;
    layer?: string;
} | {
    type: "gravity";
    acceleration?: number;
    restitution?: number;
    velocity?: number;
    duration?: never;
    delay?: number;
    repeat?: number;
    repeatType?: "loop" | "reverse";
    repeatDelay?: number | import("../core/transition.js").RepeatDelayRange;
    layer?: string;
};
/** Use the native value's range-relative precision, on the shared trajectory compiler. */
export declare function valueTrack(frames: number | readonly (number | null)[], options: WebValueAnimationOptions, from: number, velocity: number, settings: CompilationSettings): Track;
//# sourceMappingURL=value-playback.d.ts.map