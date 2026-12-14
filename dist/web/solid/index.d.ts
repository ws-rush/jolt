import { type Accessor } from 'solid-js';
import { type PresenceOptions, type MotionSetup, type AnimateValue, type PressValue, type HoverValue, type BindingOptions } from '../frameworks/binding.js';
export type { AnimateValue, PressValue, HoverValue, BindingOptions, MotionSetup, } from '../frameworks/binding.js';
export declare function createDirectives(options?: BindingOptions): {
    motion: (node: HTMLElement, setup: Accessor<MotionSetup>) => void;
    animate: (node: HTMLElement, value: Accessor<AnimateValue | undefined>) => void;
    press: (node: HTMLElement, value: Accessor<PressValue | undefined>) => void;
    hover: (node: HTMLElement, value: Accessor<HoverValue | undefined>) => void;
    inView: (node: HTMLElement, value: Accessor<AnimateValue | undefined>) => void;
};
export declare const motion: (node: HTMLElement, setup: Accessor<MotionSetup>) => void;
export declare const animate: (node: HTMLElement, value: Accessor<AnimateValue | undefined>) => void;
export declare const press: (node: HTMLElement, value: Accessor<PressValue | undefined>) => void;
export declare const hover: (node: HTMLElement, value: Accessor<HoverValue | undefined>) => void;
export declare const inView: (node: HTMLElement, value: Accessor<AnimateValue | undefined>) => void;
export type { PresenceOptions } from '../frameworks/binding.js';
/** Use `show()` with Show and `use:presence` on one retained root. SSR reads only the boolean. */
export declare function createPresence(present: Accessor<boolean>, options?: PresenceOptions): {
    show: () => boolean;
    presence(node: HTMLElement): void;
};
//# sourceMappingURL=index.d.ts.map