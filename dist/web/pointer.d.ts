import type { WebRuntime } from './public.js';
import type { FrameScheduler } from './scheduler.js';
import type { WebReadableValue } from './value.js';
import type { WebSpringOptions } from './spring-value.js';
export interface WebPointerOptions {
    axis?: 'x' | 'y' | 'both';
    /** Normalized [-1, 1], or viewport CSS pixels measured from the region center. */
    coordinates?: 'normalized' | 'pixels';
    /** Clamp each output. In normalized mode, map [-1, 1] to this range first. */
    range?: {
        x?: readonly [number, number];
        y?: readonly [number, number];
    };
    rest?: {
        x?: number;
        y?: number;
    };
    spring?: WebSpringOptions | false;
    disabled?: boolean;
}
export interface WebPointerFollow {
    readonly x: WebReadableValue;
    readonly y: WebReadableValue;
    readonly presence: WebReadableValue;
    readonly active: boolean;
    /** Pointer Events plus `(any-hover: hover)` while the source is listening; not a connected-device check. */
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
export interface PointerHost {
    runtime: WebRuntime;
    scheduler: FrameScheduler;
    reduced(): boolean;
    preference(listener: () => void): () => void;
    forget(): void;
}
export declare function createPointerFollow(region: HTMLElement, input: WebPointerOptions, host: PointerHost): WebPointerFollow;
//# sourceMappingURL=pointer.d.ts.map