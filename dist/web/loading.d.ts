import { type EffectHost } from './effect.js';
import { type LoaderStyle } from '../core/loading.js';
import type { WebInteraction } from './interaction.js';
export interface WebShimmerOptions {
    duration?: number;
}
export interface WebLoaderOptions {
    style?: LoaderStyle;
    color?: string;
    size?: number;
    duration?: number;
}
/** Callable cleanup, with controls so directly adopted scopes can suspend it. */
export interface WebLoadingEffect extends WebInteraction {
    (): void;
    readonly suspended: boolean;
    suspend(): void;
    resume(): void;
}
export declare function createShimmer(target: HTMLElement, options: WebShimmerOptions, host: EffectHost): WebLoadingEffect;
export declare function createLoader(target: HTMLElement, options: WebLoaderOptions, host: EffectHost): WebLoadingEffect;
//# sourceMappingURL=loading.d.ts.map