import { type LoaderStyle } from '../core/loading.js';
import { type ParticleOptions, type ConfettiOptions } from '../core/particle-settings.js';
export declare function shimmer(view: any, { duration }?: {
    duration?: number;
}): import("../effect-handle.js").EffectHandle;
export declare function loader(view: any, options?: {
    style?: LoaderStyle;
    size?: number;
    duration?: number;
    color?: number | string;
}): import("../effect-handle.js").EffectHandle;
type Point = {
    x: number;
    y: number;
};
export declare const reveal: (view: object, { from, duration, }?: {
    from?: Point;
    duration?: number;
}) => {
    finished: Promise<boolean>;
    pause: () => void;
    play: () => void;
    resume: () => void;
    suspend: () => void;
    get: () => number;
    stop: () => void;
    dispose: () => void;
};
export declare const conceal: (view: object, { to, duration }?: {
    to?: Point;
    duration?: number;
}) => {
    finished: Promise<boolean>;
    pause: () => void;
    play: () => void;
    resume: () => void;
    suspend: () => void;
    get: () => number;
    stop: () => void;
    dispose: () => void;
};
export declare function particles(view: object, options?: ParticleOptions): import("../effect-handle.js").EffectHandle;
export declare function confetti(view: object, options?: ConfettiOptions): import("../effect-handle.js").EffectHandle;
export {};
//# sourceMappingURL=appkit-loading.d.ts.map