import { type App, type BaseTransitionProps, type NSVElement, type ObjectDirective, type PropType, type Ref } from 'nativescript-vue';
import { type LayoutOptions, type Bindings, type MotionValue, type ScrollValue, type Target, type KeyboardState, type MotionScope, type AnimateOptions, type Keyframes, type PresetName, type SpringName, type GradientOptions, type Transition } from '../index.js';
import type { LayoutExit } from '../core/layout-exit.js';
import { type Shape, type ShapeOptions } from '../shapes/index.js';
type Host = NSVElement;
type Options = AnimateOptions | SpringName;
/** A preset name or keyframes, alone or paired with a transition. */
export type AnimateValue = PresetName | Keyframes | readonly [animation: PresetName | Keyframes, options?: Options];
/** The gradient, alone or paired with the transition for later changes. */
export type GradientValue = GradientOptions | readonly [gradient: GradientOptions, transition?: Transition | SpringName];
/** The pressed keyframes, alone or paired with a transition. */
export type PressValue = Keyframes | readonly [pressed: Keyframes, options?: Options];
export interface TransitionProps {
    /** Played when the child is inserted. */
    enter?: AnimateValue;
    /** Played before the child is removed. */
    leave?: AnimateValue;
    /** Also play `enter` on the first render. */
    appear?: boolean;
    mode?: 'in-out' | 'out-in' | 'default';
}
/**
 * Plays an animation when the element mounts, and again whenever the value changes.
 *
 * ```vue
 * <Label v-animate="'fadeInUp'" />
 * <Label v-animate="['popIn', { delay: 200 }]" />
 * ```
 */
export declare const vAnimate: ObjectDirective<Host, AnimateValue>;
/**
 * Press feedback while a finger is on the element.
 *
 * ```vue
 * <GridLayout v-press />
 * <GridLayout v-press="{ scale: 0.95 }" />
 * ```
 */
export declare const vPress: ObjectDirective<Host, PressValue | undefined>;
/**
 * Paints a native gradient behind the element, and animates to the new values when they change.
 * A change of type, or of the number of colors, applies at once.
 *
 * ```vue
 * <GridLayout v-gradient="{ type: 'linear', colors: ['#18181B', '#3F3F46'], angle: 135 }" />
 * <GridLayout v-gradient="[{ type: 'linear', colors: active ? hot : cold }, 'snappy']" />
 * ```
 */
export declare const vGradient: ObjectDirective<Host, GradientValue>;
/** The hooks `JoltTransition` hands to Vue's `BaseTransition`. */
export declare function transitionHooks(props: TransitionProps): BaseTransitionProps<Host>;
/**
 * Animates a child in and out. Vue keeps the element until the leave animation settles.
 *
 * ```vue
 * <JoltTransition enter="popIn" leave="fadeOut">
 *   <Label v-if="visible" text="Saved" />
 * </JoltTransition>
 * ```
 */
export declare const JoltTransition: import("nativescript-vue").DefineComponent<import("nativescript-vue").ExtractPropTypes<{
    enter: {
        type: PropType<AnimateValue>;
        default: undefined;
    };
    leave: {
        type: PropType<AnimateValue>;
        default: undefined;
    };
    appear: BooleanConstructor;
    mode: {
        type: PropType<TransitionProps['mode']>;
        default: undefined;
    };
}>, () => import("nativescript-vue").VNode<import("nativescript-vue").RendererNode, import("nativescript-vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("nativescript-vue").ComponentOptionsMixin, import("nativescript-vue").ComponentOptionsMixin, {}, string, import("nativescript-vue").PublicProps, Readonly<import("nativescript-vue").ExtractPropTypes<{
    enter: {
        type: PropType<AnimateValue>;
        default: undefined;
    };
    leave: {
        type: PropType<AnimateValue>;
        default: undefined;
    };
    appear: BooleanConstructor;
    mode: {
        type: PropType<TransitionProps['mode']>;
        default: undefined;
    };
}>> & Readonly<{}>, {
    enter: AnimateValue;
    leave: AnimateValue;
    appear: boolean;
    mode: "default" | "in-out" | "out-in" | undefined;
}, {}, {}, {}, string, import("nativescript-vue").ComponentProvideOptions, true, {}, any>;
/** Keyed direct children; fades entrances, snapshots removals, and moves survivors. */
export declare const JoltTransitionGroup: import("nativescript-vue").DefineComponent<import("nativescript-vue").ExtractPropTypes<{
    tag: {
        type: StringConstructor;
        default: string;
    };
    enter: {
        type: BooleanConstructor;
        default: boolean;
    };
    leave: {
        type: PropType<LayoutExit>;
        default: string;
    };
    move: {
        type: PropType<SpringName | LayoutOptions>;
        default: string;
    };
}>, () => import("nativescript-vue").VNode<import("nativescript-vue").RendererNode, import("nativescript-vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("nativescript-vue").ComponentOptionsMixin, import("nativescript-vue").ComponentOptionsMixin, {}, string, import("nativescript-vue").PublicProps, Readonly<import("nativescript-vue").ExtractPropTypes<{
    tag: {
        type: StringConstructor;
        default: string;
    };
    enter: {
        type: BooleanConstructor;
        default: boolean;
    };
    leave: {
        type: PropType<LayoutExit>;
        default: string;
    };
    move: {
        type: PropType<SpringName | LayoutOptions>;
        default: string;
    };
}>> & Readonly<{}>, {
    tag: string;
    enter: boolean;
    leave: LayoutExit;
    move: LayoutOptions | SpringName;
}, {}, {}, {}, string, import("nativescript-vue").ComponentProvideOptions, true, {}, any>;
/** Registers `v-animate`, `v-press`, `v-gradient`, `JoltTransition` and `JoltTransitionGroup`. */
export declare function install(app: App): void;
declare const _default: {
    install: typeof install;
};
export default _default;
/** Call in setup(): suspend cached components and dispose only on actual unmount. */
export declare function useMotionScope(): MotionScope;
/** A retained drawing bound through a template ref; replace/unmount disposes its owner. */
export declare function useShape(options: ShapeOptions): {
    readonly current: Shape | null;
    ref(target: Target | null): void;
};
/** Call in setup(): whether motion is reduced, kept up to date until the component unmounts. */
export declare function useReducedMotion(): Readonly<Ref<boolean>>;
/** Call in setup(): the keyboard's state, kept up to date until the component unmounts. */
export declare function useKeyboard(): Readonly<Ref<KeyboardState>>;
/** Call in setup(): a motion value that stops when the component unmounts. */
export declare function useMotionValue(initial?: number): MotionValue;
/**
 * Call in setup(): a template ref that binds motion values to the element on mount
 * and releases them on unmount. A recreated element picks the values up again.
 */
export declare function useBinding(bindings: Bindings): (element: Target | null) => void;
/**
 * Call in setup(): a scroll offset as a value. Pass its `ref` to the ScrollView's
 * template ref; it stops following when the component unmounts.
 */
export declare function useScrollValue(options?: {
    axis?: 'x' | 'y';
}): ScrollValue;
//# sourceMappingURL=index.d.ts.map