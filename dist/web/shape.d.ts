import { type EffectHost, type EffectTransition } from './effect.js';
import type { WebAnimation } from './public.js';
export interface WebShapeValues {
    d?: string;
    strokeStart?: number;
    strokeEnd?: number;
}
export interface WebShapeOptions extends WebShapeValues {
    d: string;
    viewBox: readonly [number, number, number, number];
    stroke?: string;
    fill?: string;
    strokeWidth?: number;
    lineCap?: 'butt' | 'round' | 'square';
    lineJoin?: 'miter' | 'round' | 'bevel';
    fillRule?: 'nonzero' | 'evenodd';
    /** Default stop/dispose on DOM removal; pause retains the drawing for reattachment. */
    unload?: 'stop' | 'pause';
}
export interface WebShape {
    readonly disposed: boolean;
    readonly suspended: boolean;
    animate(values: WebShapeValues, transition?: EffectTransition): WebAnimation;
    set(values: WebShapeValues): void;
    snapshot(): {
        d: string;
        strokeStart: number;
        strokeEnd: number;
        attached: boolean;
    };
    stop(): void;
    suspend(): void;
    resume(): void;
    dispose(): void;
}
export declare function createShape(target: HTMLElement, options: WebShapeOptions, host: EffectHost): WebShape;
//# sourceMappingURL=shape.d.ts.map