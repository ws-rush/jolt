import { type LayoutExit } from './core/layout-exit.js';
import { type Animation } from './engine.js';
import { type Spring, type Tween, type SpringName } from './transition.js';
import type { Target } from './types.js';
export type LayoutOptions = (Omit<Spring, 'repeat' | 'repeatType'> | Omit<Tween, 'repeat' | 'repeatType'>) & {
    /** Scale from the previous size (including content); false keeps top/inline-start edges while size snaps. Default: 'scale'. */
    size?: 'scale' | false;
    /** Fade new children from zero to their configured opacity. Default: true. */
    enter?: boolean;
    /** Snapshot only removed children; copies are noninteractive and inaccessible. */
    exit?: LayoutExit;
    /** Shared budget for concurrent leaving children. Excess/unsupported copies leave immediately. */
    maxSnapshotPixels?: number;
};
/** Animate the next layout of a container's direct children. Call before a synchronous mutation. */
export declare function animateLayout(container: Target, options?: LayoutOptions | SpringName): Animation;
export declare function animateLayout(container: Target, change: () => void, options?: LayoutOptions | SpringName): Animation;
//# sourceMappingURL=layout.d.ts.map