import { type MotionPath } from '../core/svg-path.js';
import { type ResolvedTransition } from '../core/transition.js';
import { type AnimateOptions, type Keyframes, type Preset, type Property, type SpringName, type Stagger } from './types.js';
import { type KeyframeProperty, type Scalar } from './properties.js';
export interface Plan {
    /** Internal rig constraint; applied to every sample before WAAPI compilation. */
    range?: readonly [number, number];
    property: Property;
    path?: MotionPath;
    frames: (Scalar | null)[];
    source: KeyframeProperty;
    transition: ResolvedTransition;
    relative: boolean;
    layer?: string;
}
export declare function prepare(animation: Keyframes | string, options: AnimateOptions | SpringName | undefined, presets: ReadonlyMap<string, Preset>, count: number, endless?: boolean): Plan[][];
export declare function preparation(animation: Keyframes | string, options: AnimateOptions | SpringName | undefined, presets: ReadonlyMap<string, Preset>, endless: boolean): {
    stagger: number | Stagger | undefined;
    plan: (offset: number) => Plan[];
};
//# sourceMappingURL=plan.d.ts.map