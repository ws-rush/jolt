import { type WebBlur } from './blur.js';
import { type EffectHost } from './effect.js';
export interface WebGlassOptions {
    amount?: number;
    radius?: number;
    tint?: string;
    fallbackColor?: string;
}
export interface WebGlass extends Omit<WebBlur, 'snapshot'> {
    snapshot(): {
        amount: number;
        appliedAmount: number;
        backend: 'css-backdrop-filter' | 'solid';
        reason?: 'unsupported' | 'reduced-transparency' | 'forced-colors';
        attached: boolean;
    };
}
/** Browser backdrop filtering with a solid accessibility fallback; no Liquid Glass claim. */
export declare function createGlass(target: HTMLElement, options: WebGlassOptions, host: EffectHost): WebGlass;
//# sourceMappingURL=glass.d.ts.map