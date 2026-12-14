import { type View } from '@nativescript/core';
import { radiusKeys, widthKeys } from './decoration.js';
export type LiveEdge = (typeof radiusKeys)[number] | (typeof widthKeys)[number];
export declare const liveEdges: readonly LiveEdge[];
export declare const isLiveEdge: (key: string) => key is LiveEdge;
export declare const isLivePaint: (key: string) => key is "borderRadius" | "borderWidth" | import("./color.js").ColorProperty | LiveEdge;
export declare function overlapsLivePaint(a: string, b: string): boolean;
export declare function livePaintChanges(property: string): readonly string[];
export declare function validateLivePaint(view: View, property: string): void;
export declare function livePaintConfig(view: View): string;
//# sourceMappingURL=live-paint.d.ts.map