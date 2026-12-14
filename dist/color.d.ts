import type { ColorProperty } from './core/color.js';
export { colorMixer, isColorProperty, type ColorProperty } from './core/color.js';
import { Color, type View } from '@nativescript/core';
export type ColorValue = string | Color;
export type ColorKeyframes = ColorValue | readonly (ColorValue | null)[];
export declare function parseColor(value: unknown): number;
export declare function readColor(view: View, property: ColorProperty): number;
export declare function validateColorTarget(view: View, property: ColorProperty): void;
//# sourceMappingURL=color.d.ts.map