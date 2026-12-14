import { type WebMotion } from './context.js';
import type { ScrollRealm } from './scroll-snap.js';
/** What a native-scrolling interaction needs from a runtime, without its engine. */
export interface ScrollHost {
    document: Document;
    view: ScrollRealm;
    reduced(): boolean;
    onReduced(listener: () => void): () => void;
    error(error: unknown): void;
    /** Release with the runtime; returns the unregistration. */
    own(dispose: () => void): () => void;
}
/** Create through the core, or through the engine once a feature attached it. */
export declare function scrollFeature<T>(motion: WebMotion, create: (host: ScrollHost) => T): T;
export declare function callbackOf(host: ScrollHost): (fn: () => void) => void;
/** Inline styles written here, restored only while they still hold what was written. */
export declare class OwnedStyles {
    readonly target: HTMLElement;
    private held;
    constructor(target: HTMLElement);
    set(name: string, value: string): void;
    restore(): void;
}
//# sourceMappingURL=scroll-host.d.ts.map