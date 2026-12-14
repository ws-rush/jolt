import { type WebRuntime, type WebAnimation, type WebPressOptions, type Keyframes, type Values, type AnimateOptions, type SpringName, type WebMotionScope, type WebMotionResource } from '../public.js';
export type AnimateValue = string | Keyframes | readonly [string | Keyframes, (AnimateOptions | SpringName)?];
export type PressValue = Values | readonly [Values, WebPressOptions?];
export type HoverValue = Values | readonly [Values, (AnimateOptions | SpringName)?];
export interface BindingOptions {
    /** Borrowed; never configured, released or disposed by a framework binding. */
    runtime?: WebRuntime;
}
export type MotionSetup = (scope: WebMotionScope, node: HTMLElement, runtime: WebRuntime) => void | WebMotionResource;
/** Transactional setup uses existing scope factories. Disconnect tears down and reconnect rebuilds it. */
export declare function motionBinding(node: HTMLElement, initial: MotionSetup, options?: BindingOptions): {
    readonly disposed: boolean;
    update(next: MotionSetup): void;
    destroy: () => void;
};
/** Framework-independent owner; detached nodes retain the latest declaration. */
export declare function animateBinding(node: HTMLElement, initial?: AnimateValue, options?: BindingOptions): {
    readonly current: WebAnimation | undefined;
    readonly disposed: boolean;
    update(next?: AnimateValue, replay?: boolean): WebAnimation | undefined;
    destroy: () => void;
};
export declare function pressBinding(node: HTMLElement, initial?: PressValue, options?: BindingOptions): {
    readonly disposed: boolean;
    update(next?: PressValue): void;
    destroy: () => void;
};
/**
 * Values while a mouse or pen hovers the element, as compiled `:hover` CSS applies them.
 * Transforms and opacity go on their own layer, so they combine with entrances; press
 * feedback on the same element takes over the properties it sets while pressed.
 */
export declare function hoverBinding(node: HTMLElement, initial?: HoverValue, options?: BindingOptions): {
    readonly disposed: boolean;
    update(next?: HoverValue): void;
    destroy: () => void;
};
/**
 * In-view motion as compiled CSS plays it. Where view timelines exist, it follows the
 * element from `entry 0%` to `cover 30%`, and scrolling back reverses it. Elsewhere it
 * plays once, in time, when an element that starts off screen scrolls in.
 */
export declare function inViewBinding(node: HTMLElement, initial?: AnimateValue, options?: BindingOptions): {
    readonly disposed: boolean;
    update(next?: AnimateValue): void;
    destroy: () => void;
};
export interface PresenceOptions extends BindingOptions {
    enter?: AnimateValue;
    leave?: AnimateValue;
}
/** Resolve only explicit/built-in recipes: custom registry lookup remains runtime-private. */
export declare function fromCurrent(value: AnimateValue): AnimateValue;
/** The framework retains/removes its own node; this owner only reports completed exits. */
export declare function presenceBinding(node: HTMLElement, initial: boolean, onExit: () => void, options?: PresenceOptions): {
    readonly disposed: boolean;
    update(next: boolean, settings?: PresenceOptions): void;
    destroy(): void;
};
//# sourceMappingURL=binding.d.ts.map