/** A cleanup function or a handle owned exclusively by one scope. */
export type MotionResource = (() => void) | {
    stop(): void;
} | {
    dispose(): void;
};
export interface OwnershipScope {
    readonly disposed: boolean;
    /** True while manually suspended or while the application is suspended. */
    readonly suspended: boolean;
    /** Owned handles/subscriptions, including suspended subscription factories. */
    readonly size: number;
    /** Adopt an existing handle. Completed animations are released automatically. */
    add<T extends MotionResource>(resource: T): T;
    /** Keep ownership until reset/disposal, including static resources and settled playback. */
    retain<T extends MotionResource>(resource: T): T;
    /** Construct once and retain; disposes a newly created resource if adoption fails. */
    resource<T extends MotionResource>(setup: () => T): T;
    /** Dispose one owned resource. Unowned resources are left alone. */
    release(resource: MotionResource): void;
    /** Attach a subscription, detach on suspension, and recreate on resume. */
    use(setup: () => MotionResource): () => void;
    /** Pause playable handles; cancel non-playable ones; detach subscriptions. */
    suspend(): void;
    resume(): void;
    /** Cancel all owned work without destroying the scope, e.g. when recycling a cell. */
    reset(): void;
    dispose(): void;
}
/** Ownership without the feature shortcuts, for bindings that own their own work. */
export declare function scopeOwnership(): readonly [OwnershipScope, <T extends MotionResource>(factory: () => T) => T, () => void, () => void];
//# sourceMappingURL=scope-ownership.d.ts.map