import { type WebBottomSheet, type WebBottomSheetOptions } from '../bottom-sheet.js';
import type { WebRuntime } from '../runtime.js';
export declare const gestureSheetHost: (runtime: WebRuntime) => {
    scope: (setup?: (scope: import("../scope.js").WebMotionScope) => void) => import("../scope.js").WebMotionScope;
    refresh: (target: HTMLElement) => void;
    animate: {
        (target: import("../value.js").WebMotionValue, animation: number | readonly (number | null)[], options?: import("../value-playback.js").WebValueAnimationOptions | import("../types.js").SpringName): import("../public.js").WebAnimation;
        (target: HTMLElement | readonly HTMLElement[], animation: import("../types.js").Keyframes | string, options?: import("../types.js").AnimateOptions | import("../types.js").SpringName): import("../public.js").WebAnimation;
    };
    set: {
        (target: import("../value.js").WebMotionValue, value: number): void;
        (target: HTMLElement | readonly HTMLElement[], values: import("../types.js").Values): import("../public.js").WebAnimation;
    };
    stop: {
        (target: import("../value.js").WebMotionValue, options?: {
            layer?: string;
        }): void;
        (target: HTMLElement | readonly HTMLElement[], properties?: readonly import("../properties.js").KeyframeProperty[], options?: {
            layer?: string;
        }): void;
    };
    geometry(target: HTMLElement): import("../value.js").WebBinding;
    layer(name: string): string;
    scheduler: import("../scheduler.js").FrameScheduler;
    error: (error: unknown) => void;
    after: (ms: number, action: () => void) => () => void;
    reduced: () => boolean;
    onReduced: (callback: () => void) => () => void;
    register: (target: HTMLElement, resource: import("../interaction.js").WebInteraction, refresh: () => void) => () => void;
    identity: object;
    document: Document;
    settings(): import("../../core/track.js").CompilationSettings;
    maxKeyframes: number;
    remember(animation: import("../public.js").WebAnimation): void;
    value(source: object, color: boolean): import("../value.js").NumericValue;
    visibility(callback: () => void): () => void;
    bindLayer: (target: HTMLElement, values: Partial<Record<"borderColor" | import("../properties.js").ColorProperty, import("../value.js").WebColorValue> & Record<"borderBottomLeftRadius" | "borderBottomRightRadius" | "borderRadius" | "borderTopLeftRadius" | "borderTopRightRadius" | "borderWidth" | "opacity" | "rotate" | "rotateX" | "rotateY" | "scale" | "scaleX" | "scaleY" | "shadowOffsetX" | "shadowOffsetY" | "shadowOpacity" | "shadowRadius" | "x" | "y" | import("../properties.js").DecorationProperty, import("../value.js").WebReadableValue>>, layer?: string | undefined) => import("../interaction.js").OwnedBinding;
    gestures: (target: HTMLElement, options?: import("../gestures.js").WebGesturesOptions | undefined) => import("../gestures.js").WebGestures;
    motionValue: (initial: number) => import("../value.js").WebValueHandle & Pick<import("../value.js").WebMotionValue, "set"> & import("../value.js").WebReadableValue;
};
/** The sheet on pointer gestures alone, without the native-scrolling execution. */
export declare function bottomSheet(runtime: WebRuntime, target: HTMLElement, options: WebBottomSheetOptions): WebBottomSheet;
//# sourceMappingURL=gesture-sheet.d.ts.map