import type { Animation } from './engine.js';
import type { Target } from './types.js';
export interface RevealOptions {
    /** Circle origin in DIPs from the target's top-left corner. Defaults to its center. */
    from?: {
        x: number;
        y: number;
    };
    /** Milliseconds. Defaults to 400; zero changes visibility immediately. */
    duration?: number;
}
export interface ConcealOptions {
    /** Circle destination in DIPs from the target's top-left corner. Defaults to its center. */
    to?: {
        x: number;
        y: number;
    };
    /** Milliseconds. Defaults to 400; zero changes visibility immediately. */
    duration?: number;
}
/** Reveals a view through an expanding circle, then removes the temporary clip. */
export declare function reveal(target: Target, options?: RevealOptions): Animation;
/** Contracts a view to a point, then sets visibility to 'hidden' without collapsing layout. */
export declare function conceal(target: Target, options?: ConcealOptions): Animation;
//# sourceMappingURL=reveal.d.ts.map