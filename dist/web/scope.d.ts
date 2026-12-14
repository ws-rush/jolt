import { type Host } from './context.js';
import type { WebRuntimeMethods } from './runtime-methods.js';
import type { WebColorValue, WebMapOptions, WebReadableValue } from './value.js';
/** Only explicitly adopted resources are destroyed; borrowed inputs stay alive. */
export type WebMotionResource = (() => void) | {
    dispose(): void;
} | {
    stop(): void;
};
type Factories = Pick<WebRuntimeMethods, 'animate' | 'set' | 'observeGeometry'>;
export interface WebMotionScope extends Factories {
    readonly disposed: boolean;
    readonly suspended: boolean;
    readonly size: number;
    /** Idempotent adoption. Non-playable resources are disposed on suspension. */
    add<T extends WebMotionResource>(resource: T): T;
    /** Keep static resources and settled playback until explicit release/reset/disposal. */
    retain<T extends WebMotionResource>(resource: T): T;
    /** Construct once and retain; clean up newly created resources if adoption fails. */
    resource<T extends WebMotionResource>(setup: () => T): T;
    /** Dispose one owned resource; leave borrowed/unowned resources alone. */
    release(resource: WebMotionResource): void;
    /** Document a borrowed resource. It is never paused, stopped or disposed here. */
    borrow<T extends WebMotionResource>(resource: T): T;
    scope(setup?: (scope: WebMotionScope) => void): WebMotionScope;
    /** Transactional setup, torn down on suspension and recreated on resume. */
    use(setup: (scope: WebMotionScope) => void | WebMotionResource): () => void;
    map(source: WebReadableValue, input: readonly number[], output: readonly number[], options?: WebMapOptions): WebReadableValue;
    map(source: WebReadableValue, input: readonly number[], output: readonly string[], options?: WebMapOptions): WebColorValue;
    subscribe(source: WebReadableValue, listener: (value: number) => void): () => void;
    suspend(): void;
    resume(): void;
    reset(): void;
    dispose(): void;
}
/** What a scope creates its work through: the core handle or the full engine. */
type ScopeRuntime = Factories & Pick<WebRuntimeMethods, 'scope'>;
export declare function createWebScope(runtime: ScopeRuntime, host: Host, owners: WeakMap<WebMotionResource, object>, forget: () => void, trace?: (reason: 'adopted' | 'suspended' | 'resumed' | 'disposed', resource?: WebMotionResource) => void): WebMotionScope;
export {};
//# sourceMappingURL=scope.d.ts.map