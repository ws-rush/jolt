import { EffectAnimation, type EffectHost } from './effect.js';
export interface WebTextOptions {
    by?: 'letter' | 'word';
    duration?: number;
    stagger?: number;
    delay?: number;
    y?: number;
}
export interface WebRollOptions {
    format?: (value: number) => string;
    duration?: number;
    bounce?: number;
    stagger?: number;
    delay?: number;
    direction?: 'auto' | 'up' | 'down';
    tabular?: boolean;
}
export declare function createTextAnimation(target: HTMLElement, options: WebTextOptions, host: EffectHost): EffectAnimation;
export declare function createRoll(target: HTMLElement, value: number | string, options: WebRollOptions, host: EffectHost): EffectAnimation;
//# sourceMappingURL=text-effect.d.ts.map