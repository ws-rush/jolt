import type { WebRuntimeMethods } from './runtime-methods.js';
import type { WebBinding } from './value.js';
import type { FrameScheduler } from './scheduler.js';
export interface OwnedBinding extends WebBinding {
    owns(): boolean;
    /** The browser plays the bound values from a scroll timeline. */
    timeline?(): boolean;
}
export interface WebInteraction {
    /** An explicitly retained renderer may pause through temporary DOM removal. */
    retainDetached?(): boolean;
    /**
     * A controller whose host can be hidden, such as a closed dialog, keeps its surface
     * while an ancestor leaves the surface without a box.
     */
    retainUnrendered?(): boolean;
    readonly disposed: boolean;
    readonly paused: boolean;
    pause(): void;
    play(): void;
    cancel(): void;
    dispose(): void;
}
/** Feature calls a host offers only when the feature using it passes them in. */
export interface HostFeatures extends Pick<WebRuntimeMethods, 'gestures' | 'motionValue' | 'bind' | 'scrollValue' | 'animateLayout' | 'sharedLayout'> {
    bindLayer(target: HTMLElement, values: import('./value.js').WebBindings, layer: string): OwnedBinding;
}
export type Uses<K extends keyof HostFeatures> = Pick<HostFeatures, K>;
/**
 * Pointer types a library-owned gesture accepts, by its options object. A gesture
 * that leaves touch out also leaves the surface's `touch-action` to the browser.
 */
export declare const gesturePointers: WeakMap<object, readonly string[]>;
export interface InteractionHost extends Pick<WebRuntimeMethods, 'animate' | 'set' | 'stop' | 'refresh' | 'scope'> {
    /** Retain size/origin tracking across idle periods between interactions. */
    geometry(target: HTMLElement): WebBinding;
    layer(name: string): string;
    scheduler: FrameScheduler;
    error(error: unknown): void;
    after(ms: number, action: () => void): () => void;
    reduced(): boolean;
    onReduced(callback: () => void): () => void;
    register(target: HTMLElement, resource: WebInteraction, refresh: () => void): () => void;
}
export declare function inputBlocked(target: HTMLElement, document?: Document): boolean;
export declare function inputChild(event: Event, target: HTMLElement): boolean;
/** Restore only the exact value still owned here, including its priority. */
export declare function ownStyle(target: HTMLElement, property: string, value: string): () => void;
export declare function ownAttribute(target: Element, name: string, value: string): () => void;
export declare function inputEvents(target: HTMLElement): {
    view: Window & typeof globalThis;
    on<E extends Event>(node: EventTarget, type: string, callback: (event: E) => void, passive?: boolean, capture?: boolean): void;
    dispose: () => void;
};
export declare function releasePointer(target: HTMLElement, id: number): void;
/** Cleanup keeps running after one resource fails; callers still receive the failure. */
export declare function cleanupResources(actions: readonly (() => void)[]): void;
//# sourceMappingURL=interaction.d.ts.map