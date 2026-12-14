import type { AnimateOptions, Keyframes } from './types.js';
export interface Preset {
    keyframes: Keyframes;
    transition: AnimateOptions;
}
/** Add custom preset names through module augmentation, with `true` as each value. */
export interface Presets {
}
export { presets } from './core/presets.js';
import { presets } from './core/presets.js';
export type PresetName = keyof typeof presets | Extract<keyof Presets, string>;
/** Registers a custom preset. Registering it again replaces it for future animations. */
export declare function definePreset(name: PresetName, preset: Preset): void;
export declare function getPreset(name: PresetName): Preset;
//# sourceMappingURL=presets.d.ts.map