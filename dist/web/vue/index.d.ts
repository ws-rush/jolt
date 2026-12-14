import type { LayoutExit } from '../../core/layout-exit.js';
import { type PropType, type Ref, type ComponentPublicInstance } from 'vue';
import { type AnimateOptions, type Keyframes, type Preset, type KeyframeProperty, type RuntimeOptions, type SpringName, type Values, type WebAnimation, type WebConfig, type WebRuntime, type WebLayoutOptions, type WebMotionScope, type WebMotionResource, type WebShape, type WebShapeOptions } from '../public.js';
export { createViewportEnterDirective } from './viewport-directive.js';
export type { WebViewportDirectiveOptions } from './viewport-directive.js';
export interface WebMotionOptions extends RuntimeOptions {
    /** Borrow the host's context for its declared surface; never dispose/reconfigure it. */
    runtime?: WebRuntime;
    /** Applied once per entering element, after insertion and before playback. */
    initial?: Values;
    enter?: Preset;
    leave?: Preset;
}
/** Experimental DOM-ref adapter. Call synchronously inside a Vue setup scope. */
export declare function useWebMotion(target: Readonly<Ref<HTMLElement | null | undefined>>, options?: WebMotionOptions): {
    /** Run after mount; rebuild on ref replacement and KeepAlive reactivation. */
    use: (setup: (scope: WebMotionScope, target: HTMLElement, runtime: WebRuntime) => void | WebMotionResource) => () => void;
    /** Retain the returned resource through KeepAlive; replace/dispose with the ref. */
    resource: (setup: (scope: WebMotionScope, target: HTMLElement, runtime: WebRuntime) => void | WebMotionResource) => () => void;
    /** Bind to <Transition v-bind="motion.transition">; keep user hooks on Vue. */
    transition: {
        css: false;
        onEnter: (el: Element, done: () => void) => void;
        onLeave: (el: Element, done: () => void) => void;
        onEnterCancelled: (el: Element) => void;
        onLeaveCancelled: (el: Element) => void;
    };
    animate(keyframes: Keyframes | string, transition?: AnimateOptions | SpringName): WebAnimation;
    set(values: Values): WebAnimation;
    /** The scope that owns work on the current element, for feature functions. */
    scope(): WebMotionScope;
    stop(properties?: readonly KeyframeProperty[], config?: {
        layer?: string;
    }): void;
    configure(config: WebConfig): void;
};
/** Retained DOM drawing; borrows an optional runtime without disposing its owner. */
export declare function useShape(options: WebShapeOptions, context?: WebMotionOptions): {
    ref(element: Element | ComponentPublicInstance | null): void;
    readonly current: WebShape | undefined;
};
/** SSR starts at false; after mount observe the effective preference of one runtime. */
export declare function useReducedMotion(borrowed?: WebRuntime): Readonly<Ref<boolean>>;
/** DOM counterpart to the native group; children must have stable Vue keys. */
export declare const JoltTransitionGroup: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    tag: {
        type: StringConstructor;
        default: string;
    };
    runtime: PropType<WebRuntime>;
    enter: {
        type: BooleanConstructor;
        default: boolean;
    };
    leave: {
        type: PropType<LayoutExit>;
        default: string;
    };
    move: {
        type: PropType<SpringName | WebLayoutOptions>;
        default: string;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    tag: {
        type: StringConstructor;
        default: string;
    };
    runtime: PropType<WebRuntime>;
    enter: {
        type: BooleanConstructor;
        default: boolean;
    };
    leave: {
        type: PropType<LayoutExit>;
        default: string;
    };
    move: {
        type: PropType<SpringName | WebLayoutOptions>;
        default: string;
    };
}>> & Readonly<{}>, {
    tag: string;
    enter: boolean;
    leave: LayoutExit;
    move: SpringName | WebLayoutOptions;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
//# sourceMappingURL=index.d.ts.map