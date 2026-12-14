import type { View } from '@nativescript/core';
import type { Mix } from './mixer.js';
import type { Property } from './properties.js';
/** The channel of regular animations; layers are named next to it. */
export declare const BASE = "";
export declare const multiplies: (property: Property) => property is "opacity" | "scaleX" | "scaleY";
export declare const identity: (property: Property) => 0 | 1;
export declare const layerable: (property: Property) => property is "opacity" | "x" | "y" | "scaleX" | "scaleY" | "rotate" | "rotateX" | "rotateY";
/** What the engine holds instead of a driver handle while a property is mixed. */
export declare class MixHandle {
    readonly mix: Mix;
    readonly key: string;
    constructor(mix: Mix, key: string);
    elapsed(): number;
    control(position: number, paused: boolean): void;
}
export declare function mixOf(view: View, property: Property): Mix | undefined;
export declare function mixesOf(view: View): Mix[];
export declare function mixAt(view: View, property: Property, create?: (view: View, property: Property) => Mix): Mix;
export declare function forgetMix(mix: Mix): void;
//# sourceMappingURL=mixes.d.ts.map