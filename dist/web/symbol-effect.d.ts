import type { PlatformHost } from './platform-host.js';
import type { WebAnimation } from './public.js';
import type { WebInteraction } from './interaction.js';
export type WebSymbolEffectName = 'bounce' | 'pulse' | 'scale' | 'variableColor' | {
    replace: HTMLElement | SVGElement;
};
export interface WebSymbolEffectOptions {
    speed?: number;
    repeat?: boolean;
}
export interface WebSymbolEffect extends WebAnimation, WebInteraction {
}
/** Animate an application-owned icon wrapper; this API does not load SF Symbols. */
export declare function createSymbolEffect(target: HTMLElement, effect: WebSymbolEffectName, options: WebSymbolEffectOptions, host: PlatformHost): WebSymbolEffect;
//# sourceMappingURL=symbol-effect.d.ts.map