import { type PointerCoordinatesOptions } from './core/pointer.js';
import { type DerivedValue, type SpringValueOptions } from './motion-value.js';
import type { Target } from './types.js';
export interface PointerOptions extends PointerCoordinatesOptions {
    /** Native local DIPs, or normalized [-1, 1], measured from the region center. */
    coordinates?: 'normalized' | 'pixels';
    spring?: SpringValueOptions | false;
}
export interface PointerFollow {
    readonly x: DerivedValue;
    readonly y: DerivedValue;
    /** 1 inside the region, 0 on exit, suspension or unavailable input. */
    readonly presence: DerivedValue;
    readonly active: boolean;
    /** Whether this loaded view has a supported hover API; does not detect a connected mouse. */
    readonly available: boolean;
    readonly disposed: boolean;
    readonly suspended: boolean;
    update(state: {
        disabled: boolean;
    }): void;
    refresh(): void;
    suspend(): void;
    resume(): void;
    dispose(): void;
}
/** Hover from mice and supported hovering pens. Ordinary touch is not hover. */
export declare function pointerFollow(target: Target, input?: PointerOptions): PointerFollow;
//# sourceMappingURL=pointer.d.ts.map