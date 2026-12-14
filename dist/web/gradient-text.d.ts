import { type GradientTextDefinition } from '../core/gradient-text.js';
import { type EffectHost } from './effect.js';
import type { Transition } from './types.js';
import type { WebAnimation } from './public.js';
export interface WebGradientTextOptions extends GradientTextDefinition<string> {
}
export interface WebGradientText {
    readonly disposed: boolean;
    readonly suspended: boolean;
    play(transition?: Transition): WebAnimation;
    suspend(): void;
    resume(): void;
    stop(): void;
    refresh(): void;
    snapshot(): {
        attached: boolean;
        playing: boolean;
        backend: 'css-text-clip' | 'plain-text';
    };
    dispose(): void;
}
/** Uses the original text node: no bitmap, cloned text, or extra accessible content. */
export declare function createGradientText(target: HTMLElement, options: WebGradientTextOptions, host: EffectHost): WebGradientText;
//# sourceMappingURL=gradient-text.d.ts.map