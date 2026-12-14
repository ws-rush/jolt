import { type ColorValue } from './color.js';
import { valueSource, type DerivedValue, type DerivedColor } from './motion-value.js';
import type { GradientFrame } from './gradient.js';
import type { GradientComponent } from './core/gradient.js';
export { cloneFrame, put, take } from './core/gradient.js';
export type { GradientComponent } from './core/gradient.js';
export interface GradientBindings {
    colors?: readonly (ColorValue | DerivedColor)[];
    stops?: readonly (number | DerivedValue)[];
    angle?: number | DerivedValue;
    center?: {
        readonly x?: number | DerivedValue;
        readonly y?: number | DerivedValue;
    };
    radius?: number | DerivedValue;
}
export type GradientSource = ReturnType<typeof valueSource>;
export type GradientComponentValue = number | GradientSource;
export type GradientPatch = Map<GradientComponent, GradientComponentValue>;
/** Validate structural/static inputs before touching any existing owner. */
export declare function gradientPatch(values: GradientBindings, count: number): GradientPatch;
export interface GradientBase {
    at(delta: number): GradientFrame;
    remaining: number;
    elapsed(): number;
}
/** Native windows share a source clock. Only setup/commands/window boundaries enter JS. */
export declare function gradientProgram(base: GradientBase, bindings: GradientPatch): {
    current: GradientFrame;
    frames: GradientFrame[];
    times: number[];
    duration: number;
    remaining: number;
    elapsed: () => number;
    at: (delta: number) => GradientFrame;
};
//# sourceMappingURL=gradient-binding.d.ts.map