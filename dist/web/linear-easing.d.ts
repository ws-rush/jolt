import type { Point } from './curve.js';
import { type Property } from './types.js';
export interface Contribution {
    property: Property;
    points: readonly Point[];
    time: number;
    paused: boolean;
}
/**
 * The CSS `linear()` easing that plays every contribution between its first and last
 * pose, when they all follow one normalized curve from the start. Each transform
 * argument and the opacity are then affine in that curve's progress, which is how
 * browsers interpolate two keyframes with matching transform functions.
 */
export declare function sharedProgress(entries: readonly Contribution[], duration: number, tolerance: Partial<Record<Property, number>>): string | undefined;
//# sourceMappingURL=linear-easing.d.ts.map