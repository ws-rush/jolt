import { type EffectHost } from './effect.js';
export interface WebLiquidOptions {
    intensity?: number;
    duration?: number;
}
export interface WebLiquid {
    readonly disposed: boolean;
    readonly paused: boolean;
    readonly suspended: boolean;
    readonly diagnostics: {
        backend: 'svg-filter' | 'none';
        reason?: string;
        frames: number;
    };
    pause(): void;
    play(): void;
    suspend(): void;
    resume(): void;
    stop(): void;
    cancel(): void;
    dispose(): void;
}
export declare function createLiquid(target: HTMLImageElement, options: WebLiquidOptions, host: EffectHost): WebLiquid;
//# sourceMappingURL=liquid.d.ts.map