import { type EffectHost } from './effect.js';
export declare function bounded(value: number, name: string, min: number, max: number): number;
/** Continuous work uses the context's one clock, including hidden-time exclusion. */
export declare class SurfaceLoop {
    readonly target: HTMLElement;
    readonly host: EffectHost;
    private paint;
    private cleanup;
    private valid;
    private clock;
    private off;
    private ended;
    private held;
    private task;
    constructor(target: HTMLElement, host: EffectHost, paint: (elapsed: number, reduced: boolean) => void, cleanup: () => void, valid?: () => boolean);
    get disposed(): boolean;
    get paused(): boolean;
    get suspended(): boolean;
    time(): number;
    refresh(): void;
    private draw;
    pause(): void;
    play(): void;
    suspend(): void;
    resume(): void;
    cancel(): void;
    stop(): void;
    dispose(): void;
}
//# sourceMappingURL=surface-effect.d.ts.map