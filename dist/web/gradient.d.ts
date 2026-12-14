import { type EffectHost, type EffectTransition } from './effect.js';
import type { WebReadableValue, WebColorValue } from './value.js';
import type { WebAnimation } from './public.js';
export type WebGradientType = 'linear' | 'radial' | 'conic';
export interface WebGradientValues {
    colors?: readonly string[];
    stops?: readonly number[];
    angle?: number;
    center?: {
        x?: number;
        y?: number;
    };
    radius?: number;
}
export interface WebGradientBindings {
    colors?: readonly (string | WebColorValue)[];
    stops?: readonly (number | WebReadableValue)[];
    angle?: number | WebReadableValue;
    center?: {
        x?: number | WebReadableValue;
        y?: number | WebReadableValue;
    };
    radius?: number | WebReadableValue;
}
export interface WebGradientOptions extends WebGradientBindings {
    type: WebGradientType;
    colors: NonNullable<WebGradientBindings['colors']>;
}
export interface WebGradient {
    readonly type: WebGradientType;
    readonly disposed: boolean;
    readonly suspended: boolean;
    animate(values: WebGradientValues, transition?: EffectTransition): WebAnimation;
    set(values: WebGradientValues): void;
    bind(values: WebGradientBindings): () => void;
    stop(): void;
    suspend(): void;
    resume(): void;
    remove(): void;
    dispose(): void;
}
export declare function createGradient(target: HTMLElement, options: WebGradientOptions, host: EffectHost): WebGradient;
//# sourceMappingURL=gradient.d.ts.map