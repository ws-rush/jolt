import type { Transition } from './transition.js';
/** The finite two-endpoint recipes supported by all three execution adapters. */
export type PortablePresetName = 'fadeIn' | 'fadeInUp' | 'fadeInDown' | 'fadeInLeft' | 'fadeInRight' | 'zoomIn' | 'popIn' | 'flipInX' | 'flipInY' | 'fadeOut' | 'fadeOutUp' | 'fadeOutDown' | 'fadeOutLeft' | 'fadeOutRight' | 'zoomOut';
export interface PresetParameters {
    /** Points on Apple, DIP in NativeScript, CSS pixels on Web. */
    distance?: number;
    scale?: number;
    direction?: 'up' | 'down' | 'left' | 'right';
    /** Override all channels with a finite tween in milliseconds (including zero). */
    duration?: number;
}
type Channel = 'x' | 'y' | 'scale' | 'rotateX' | 'rotateY' | 'opacity';
export interface PresetRecipe {
    keyframes: Partial<Record<Channel, number | readonly number[]>>;
    transition: Transition & Partial<Record<Channel, Transition>>;
}
/** Pure recipe construction; registration and resource ownership stay in the runtime. */
export declare function createPreset(name: PortablePresetName, parameters?: PresetParameters): PresetRecipe;
export {};
//# sourceMappingURL=preset-recipe.d.ts.map