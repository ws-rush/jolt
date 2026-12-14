import { EffectAnimation, type EffectHost } from './effect.js';
export interface WebRevealOptions {
    from?: {
        x: number;
        y: number;
    };
    duration?: number;
}
export interface WebConcealOptions {
    to?: {
        x: number;
        y: number;
    };
    duration?: number;
}
export declare function createReveal(target: HTMLElement, opening: boolean, options: WebRevealOptions | WebConcealOptions, host: EffectHost): EffectAnimation;
//# sourceMappingURL=reveal.d.ts.map