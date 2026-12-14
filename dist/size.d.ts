import type { Animation } from './engine.js';
import { type Spring, type SpringName, type Tween } from './transition.js';
import { type SizeValues } from './size-layout.js';
import type { Target } from './types.js';
export type SizeDimensions = SizeValues;
export type SizeOptions = Omit<Spring, 'repeat' | 'repeatType' | 'repeatDelay'> | Omit<Tween, 'repeat' | 'repeatType' | 'repeatDelay' | 'times' | 'easeTrack'>;
export interface SizeAnimation extends Animation {
    pause(): void;
    play(): void;
    readonly paused: boolean;
    /** Hold the current size; restore:true releases the temporary size back to the original declaration. */
    stop(options?: {
        restore?: boolean;
    }): void;
}
/** Animate the actual layout box, including intrinsic auto sizes. Layout runs in JS on the UI thread. */
export declare function animateSize(target: Target, dimensions: SizeDimensions, options?: SizeOptions | SpringName): SizeAnimation;
export declare function animateSize(target: Target, dimensions: SizeDimensions, change: () => void, options?: SizeOptions | SpringName): SizeAnimation;
//# sourceMappingURL=size.d.ts.map