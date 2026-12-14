/** A cleanup function that can also hold its effect in place. */
export interface EffectHandle {
    (): void;
    /** True once the effect was stopped or ended on its own. */
    readonly disposed: boolean;
    readonly paused: boolean;
    readonly suspended: boolean;
    pause(): void;
    play(): void;
    /** A second hold for lifecycle owners; it never clears a `pause()`. */
    suspend(): void;
    resume(): void;
    cancel(): void;
    dispose(): void;
}
export interface EffectSource {
    readonly ended: boolean;
    stop(): void;
    hold(held: boolean): void;
}
export declare function effectHandle(source?: EffectSource): EffectHandle;
/** Freezes a layer tree at its current time. */
export declare function holdLayer(layer: CALayer): void;
export declare function releaseLayer(layer: CALayer): void;
//# sourceMappingURL=effect-handle.d.ts.map