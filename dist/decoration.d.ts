import { type DecorationProperty } from './core/decoration.js';
export { clampDecoration, isDecorationProperty, decorationProperties, type DecorationProperty, } from './core/decoration.js';
import { type View } from '@nativescript/core';
type Shadow = Exclude<View['boxShadow'], string>[number];
export declare const radiusKeys: readonly ["borderTopLeftRadius", "borderTopRightRadius", "borderBottomRightRadius", "borderBottomLeftRadius"];
export declare const widthKeys: readonly ["borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth"];
export declare const isWritingDecoration: (view: View) => boolean;
/** Core lengths may be numbers, px strings or parsed { value, unit } lengths. */
export declare function dip(value: unknown): number;
export declare function singleShadow(view: View): Shadow;
export declare function validateDecorationTarget(view: View, property: DecorationProperty): void;
export declare function validateDecorationFrames(property: DecorationProperty, frames: readonly (number | null)[]): void;
export declare function readDecoration(view: View, property: DecorationProperty): number;
export declare function writeDecoration(view: View, property: DecorationProperty, raw: number): void;
//# sourceMappingURL=decoration.d.ts.map