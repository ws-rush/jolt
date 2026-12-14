import { type ReorderKey } from './reorder.js';
import { type LayoutExit, type ResolvedLayoutExit } from './layout-exit.js';
import type { Animation } from './playback.js';
export interface ListChanges<T> {
    readonly disposed: boolean;
    readonly paused: boolean;
    update(items: readonly T[]): Animation;
    stop(): void;
    pause(): void;
    play(): void;
    dispose(): void;
}
export interface ListChangeRow<K, Target> {
    key: K;
    target: Target;
    x: number;
    y: number;
}
export interface ListChangeCopy {
    pixels: number;
    play(exit: ResolvedLayoutExit): Animation;
    dispose(): void;
}
export interface ListChangeHost<T, K, Target> {
    items(): readonly T[];
    rows(): readonly ListChangeRow<K, Target>[];
    render(items: readonly T[]): void;
    /** Resolve after the renderer commits; cancellation must prevent late work. */
    layout(callback: () => void): () => void;
    /** Freeze the first visible key and local offset, with nearest-index fallback. */
    anchor(keys: readonly K[]): (next: readonly K[]) => void;
    /** Optional native reader capture. Restore after motion/cleanup, including cancellation. */
    captureFocus?(): () => void;
    capture(target: Target, budget: number): ListChangeCopy | undefined;
    move(target: Target, x: number, y: number, enter: boolean): {
        animation: Animation;
        dispose(): void;
    };
    reduced(): boolean;
    observe(changed: {
        stop(): void;
        dispose(): void;
        recycle(target: Target): void;
    }): () => void;
}
export interface ListChangesOptions<T, K extends ReorderKey = ReorderKey> {
    key(item: T): K;
    enter?: boolean;
    exit?: LayoutExit;
    maxSnapshotPixels?: number;
}
/** Key diff and lifecycle shared by Core ListView and explicit DOM/virtualizer adapters. */
export declare function createListChanges<T, K extends ReorderKey, Target>(options: ListChangesOptions<T, K>, host: ListChangeHost<T, K, Target>): ListChanges<T>;
//# sourceMappingURL=list-changes.d.ts.map