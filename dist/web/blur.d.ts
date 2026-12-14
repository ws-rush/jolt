import { type EffectHost, type EffectTransition } from './effect.js';
import type { WebAnimation } from './public.js';
export interface WebBlurOptions {
    amount?: number;
    radius?: number;
    /** Kept for shared options. Web blur does not emulate iOS material tint. */
    style?: 'system' | 'light' | 'dark';
    mode?: 'content' | 'backdrop';
}
export interface WebBlur {
    readonly disposed: boolean;
    readonly suspended: boolean;
    animate(amount: number, transition?: EffectTransition): WebAnimation;
    set(amount: number): void;
    stop(): void;
    suspend(): void;
    resume(): void;
    snapshot(): {
        amount: number;
        appliedAmount: number;
        backend: 'css-filter' | 'css-backdrop-filter' | 'none';
        attached: boolean;
    };
    dispose(): void;
}
export declare function createBlur(target: HTMLElement, options: WebBlurOptions, host: EffectHost): WebBlur;
//# sourceMappingURL=blur.d.ts.map