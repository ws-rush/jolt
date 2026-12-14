import { type Property } from './types.js';
import { type TransformProperty } from './properties.js';
export type Pose = Record<TransformProperty, number> & Partial<Record<Property, number>>;
export type { Contribution } from './linear-easing.js';
import type { Contribution } from './linear-easing.js';
export interface Rest {
    property: Property;
    value: number;
}
export declare const tolerance: Pose;
export declare function poseAt(entries: readonly Contribution[], rest: readonly Rest[], future?: number, side?: 'left' | 'right'): Pose;
export declare function formatPose(p: Pose, baseline: string): {
    transform: string;
    opacity: string;
    paint: Record<string, string>;
};
export declare function compose(entries: readonly Contribution[], rest: readonly Rest[], baseline: string, maxKeyframes: number, linearEasing?: boolean): {
    duration: number;
    frames: Keyframe[];
    transform: string;
    opacity: string;
    paint: Record<string, string>;
};
//# sourceMappingURL=compose.d.ts.map