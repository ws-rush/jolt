import type { DesktopMotion } from './finite.js';
export interface PanSample {
    phase: 'begin' | 'change' | 'end' | 'cancel';
    x: number;
    y: number;
    vx: number;
    vy: number;
}
export declare function pan(view: object, onPan: (sample: PanSample) => void): () => void;
type Axis = 'x' | 'y';
type Limits = readonly [number, number];
export declare function drag(owner: DesktopMotion, options?: {
    bounds?: Partial<Record<Axis, Limits>>;
    snap?: Partial<Record<Axis, readonly number[]>>;
    axis?: Axis | 'both';
    onPan?: (sample: PanSample) => void;
}): () => void;
export declare function pinch(owner: DesktopMotion, bounds?: Limits): () => void;
export declare const rotate: (owner: DesktopMotion) => () => void;
export {};
//# sourceMappingURL=appkit-gestures.d.ts.map