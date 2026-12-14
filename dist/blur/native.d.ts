import { type View } from '@nativescript/core';
import type { Track } from '../track.js';
import type { BlurOptions, BlurSnapshot } from './types.js';
export interface BlurPainter {
    paint(amount: number): void;
    play(track: Track): void;
    control(time: number, paused: boolean): void;
    resize(): void;
    snapshot(): BlurSnapshot;
    dispose(): void;
}
type Factory = (view: View, options: Required<BlurOptions>) => BlurPainter;
/** Internal seam for lifecycle tests. */
export declare function setBlurFactory(value: Factory | undefined): void;
export declare const createBlur: Factory;
export {};
//# sourceMappingURL=native.d.ts.map