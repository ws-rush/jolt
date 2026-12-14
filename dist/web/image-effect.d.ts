import { type EffectHost } from './effect.js';
import type { WebAnimation } from './public.js';
export type WebImageEffectName = 'ripple' | 'distortion' | 'dissolve';
export interface WebImageEffectOptions {
    origin?: {
        x: number;
        y: number;
    };
    amplitude?: number;
    radius?: number;
    duration?: number;
    seed?: number;
    to?: HTMLImageElement;
    paused?: boolean;
}
export interface WebImageEffect extends WebAnimation {
    readonly disposed: boolean;
    cancel(): void;
    dispose(): void;
    readonly diagnostics: {
        backend: 'svg-filter' | 'none';
        reason?: string;
        frames: number;
    };
    reverse(): void;
    finish(): void;
}
export declare function createImageEffect(target: HTMLImageElement, effect: WebImageEffectName, options: WebImageEffectOptions, host: EffectHost): WebImageEffect;
//# sourceMappingURL=image-effect.d.ts.map