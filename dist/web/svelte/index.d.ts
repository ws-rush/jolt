import { type PresenceOptions, type MotionSetup, type AnimateValue, type PressValue, type HoverValue, type BindingOptions } from '../frameworks/binding.js';
export type { AnimateValue, PressValue, HoverValue, BindingOptions, MotionSetup, } from '../frameworks/binding.js';
/** Svelte DOM actions; each action owns only its own resources. */
export declare function animate(node: HTMLElement, value?: AnimateValue): {
    readonly current: import("../public.js").WebAnimation | undefined;
    readonly disposed: boolean;
    update(next?: AnimateValue, replay?: boolean): import("../public.js").WebAnimation | undefined;
    destroy: () => void;
};
export declare function press(node: HTMLElement, value?: PressValue): {
    readonly disposed: boolean;
    update(next?: PressValue): void;
    destroy: () => void;
};
export declare function hover(node: HTMLElement, value?: HoverValue): {
    readonly disposed: boolean;
    update(next?: HoverValue): void;
    destroy: () => void;
};
export declare function inView(node: HTMLElement, value?: AnimateValue): {
    readonly disposed: boolean;
    update(next?: AnimateValue): void;
    destroy: () => void;
};
/** Create actions borrowing an application-owned runtime. */
export declare function createActions(options: BindingOptions): {
    motion: (node: HTMLElement, setup: MotionSetup) => {
        readonly disposed: boolean;
        update(next: MotionSetup): void;
        destroy: () => void;
    };
    animate: (node: HTMLElement, value?: AnimateValue) => {
        readonly current: import("../public.js").WebAnimation | undefined;
        readonly disposed: boolean;
        update(next?: AnimateValue, replay?: boolean): import("../public.js").WebAnimation | undefined;
        destroy: () => void;
    };
    press: (node: HTMLElement, value?: PressValue) => {
        readonly disposed: boolean;
        update(next?: PressValue): void;
        destroy: () => void;
    };
    hover: (node: HTMLElement, value?: HoverValue) => {
        readonly disposed: boolean;
        update(next?: HoverValue): void;
        destroy: () => void;
    };
    inView: (node: HTMLElement, value?: AnimateValue) => {
        readonly disposed: boolean;
        update(next?: AnimateValue): void;
        destroy: () => void;
    };
};
/** Scoped setup for values, pointer, drag, scroll, timelines, layout and diagnostics. */
export declare function motion(node: HTMLElement, setup: MotionSetup): {
    readonly disposed: boolean;
    update(next: MotionSetup): void;
    destroy: () => void;
};
export type { PresenceOptions } from '../frameworks/binding.js';
/** A readable retained-presence store plus its DOM action. Create during component initialization. */
export declare function createPresence(initial: boolean, options?: PresenceOptions): {
    subscribe: (this: void, run: import("svelte/store").Subscriber<boolean>, invalidate?: () => void) => import("svelte/store").Unsubscriber;
    set(next: boolean): void;
    presence(node: HTMLElement): {
        destroy(): void;
    };
    destroy: () => void;
};
//# sourceMappingURL=index.d.ts.map