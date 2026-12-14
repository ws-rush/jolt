import { type ListChanges, type ListChangesOptions as CommonOptions } from '../core/list-changes.js';
import type { ReorderKey } from '../core/reorder.js';
import type { Animation } from '../core/playback.js';
import type { AnimateOptions, SpringName } from './types.js';
import type { FrameScheduler } from './scheduler.js';
import type { ResolvedLayoutExit } from '../core/layout-exit.js';
export type { ListChanges } from '../core/list-changes.js';
export interface WebListAdapter<T, K extends ReorderKey = ReorderKey> {
    items(): readonly T[];
    /** Reconcile keyed DOM synchronously; do not replace surviving nodes. */
    render(items: readonly T[]): void;
    rows(): readonly {
        key: K;
        target: HTMLElement;
    }[];
    /** Virtualizers must restore their own key/index and intra-row offset. */
    anchor?(keys: readonly K[]): (next: readonly K[]) => void;
    /** Notify before a realized element is reused for a different key. Required for virtualizers. */
    observeRecycling?(recycle: (target: HTMLElement) => void): () => void;
    virtualized?: boolean;
}
export interface WebListChangesOptions<T, K extends ReorderKey = ReorderKey> extends CommonOptions<T, K> {
    adapter: WebListAdapter<T, K>;
    move?: AnimateOptions | SpringName;
    /** Scrolling viewport, defaulting to the container itself. */
    axis?: 'x' | 'y';
    scroll?: HTMLElement;
}
export interface WebListHost {
    scheduler: FrameScheduler;
    reduced(): boolean;
    preference(callback: () => void): () => void;
    animate(target: HTMLElement, x: number, y: number, enter: boolean): {
        animation: Animation;
        dispose(): void;
    };
    exit(target: HTMLElement, pose: ResolvedLayoutExit): Animation;
    release(target: HTMLElement): void;
    forget(): void;
}
export declare function createWebListChanges<T, K extends ReorderKey>(container: HTMLElement, options: WebListChangesOptions<T, K>, host: WebListHost): ListChanges<T>;
//# sourceMappingURL=list-changes.d.ts.map