import { type RefObject } from 'react';
import { type PresenceOptions, type MotionSetup, type AnimateValue, type PressValue, type HoverValue, type BindingOptions } from '../frameworks/binding.js';
export type { AnimateValue, PressValue, HoverValue, BindingOptions, MotionSetup, } from '../frameworks/binding.js';
/** DOM work starts after commit. React SSR never reads a ref or creates a runtime. */
export declare function useAnimate<T extends HTMLElement>(ref: RefObject<T | null>, value?: AnimateValue, options?: BindingOptions): (animation: AnimateValue) => import("../public.js").WebAnimation | undefined;
export declare function usePress<T extends HTMLElement>(ref: RefObject<T | null>, value?: PressValue, options?: BindingOptions): void;
/** Values while a mouse or pen hovers the element, as CSS `:hover` would apply them. */
export declare function useHover<T extends HTMLElement>(ref: RefObject<T | null>, value?: HoverValue, options?: BindingOptions): void;
/** Plays the animation once, when the element first scrolls into view. */
export declare function useInView<T extends HTMLElement>(ref: RefObject<T | null>, value?: AnimateValue, options?: BindingOptions): void;
/** Own runtime resources for this committed DOM ref. Memoize setup to preserve the resource graph. */
export declare function useMotion<T extends HTMLElement>(ref: RefObject<T | null>, setup: MotionSetup, options?: BindingOptions): void;
export type { PresenceOptions } from '../frameworks/binding.js';
/** Render while the returned boolean is true; retain the same ref/key through an interrupted exit. */
export declare function usePresence<T extends HTMLElement>(ref: RefObject<T | null>, present: boolean, options?: PresenceOptions): boolean;
//# sourceMappingURL=index.d.ts.map