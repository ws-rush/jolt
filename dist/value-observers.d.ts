import { Color } from '@nativescript/core';
export interface SubscribeOptions {
    /** Deliver the current value synchronously when subscribing. Defaults to true. */
    immediate?: boolean;
}
/** `time` is milliseconds on the native animation clock, shared by a notification batch. */
export type ValueListener<T> = (value: T, time: number) => void;
/** Root-owned subscriptions; mappings are evaluated only for consumers that opted in. */
export declare class ValueObservers {
    private readonly read;
    private readonly isRunning?;
    private readonly observers;
    private running;
    constructor(read: (time: number) => number, isRunning?: (() => boolean) | undefined);
    get size(): number;
    get active(): boolean;
    subscribe(read: (value: number) => number, color: boolean, listener: ValueListener<number | Color>, options?: SubscribeOptions): () => void;
    changed(running: boolean): void;
    clear(): void;
    snapshot(time: number): () => void;
}
//# sourceMappingURL=value-observers.d.ts.map