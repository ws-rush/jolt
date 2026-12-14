import { type LayerProperty } from './appkit-layer.js';
import { type DesktopMotionOptions } from './finite.js';
export type { DesktopAnimation, DesktopKeyframes, DesktopMotionOptions, DesktopOrigin, } from './finite.js';
export type DesktopMotion = ReturnType<typeof appKitMotion>;
export type DesktopProperty = import('./finite.js').DesktopProperty | LayerProperty;
export type DesktopValues = import('./finite.js').DesktopValues<LayerProperty>;
export type DesktopTransition = import('./finite.js').DesktopTransition & {
    haptic?: import('../core/haptic.js').HapticStyle | false;
};
export type DesktopOptions = DesktopTransition;
interface AppKitPoint {
    x: number;
    y: number;
}
interface AppKitLayer {
    anchorPoint: AppKitPoint;
    position: AppKitPoint;
    bounds: {
        size: {
            width: number;
            height: number;
        };
    };
    valueForKeyPath(key: string): number;
    setValueForKeyPath(value: number, key: string): void;
    presentationLayer(): AppKitLayer | null;
    addAnimationForKey(animation: unknown, key: string): void;
    removeAnimationForKey(key: string): void;
    animationKeys(): {
        count: number;
        objectAtIndex(index: number): unknown;
    } | null;
}
export declare function appKitMotion(view: {
    window?: {
        occlusionState: number;
        miniaturized: boolean;
        visible: boolean;
    } | null;
    wantsLayer: boolean;
    layer: AppKitLayer;
    postsFrameChangedNotifications: boolean;
    superview?: {
        flipped: boolean;
    } | null;
}, options?: DesktopMotionOptions): {
    target: {
        window?: {
            occlusionState: number;
            miniaturized: boolean;
            visible: boolean;
        } | null;
        wantsLayer: boolean;
        layer: AppKitLayer;
        postsFrameChangedNotifications: boolean;
        superview?: {
            flipped: boolean;
        } | null;
    };
    animate: {
        (property: "backgroundColor" | "borderColor" | "borderRadius" | "borderWidth" | "color" | "opacity" | "rotate" | "rotateX" | "rotateY" | "scaleX" | "scaleY" | "shadowOffsetX" | "shadowOffsetY" | "shadowOpacity" | "shadowRadius" | "x" | "y", to: number, options?: import("./finite.js").DesktopTransition | import("../transition.js").SpringName): import("./finite.js").DesktopAnimation;
        (values: Partial<Record<"backgroundColor" | "borderColor" | "borderRadius" | "borderWidth" | "color" | "opacity" | "rotate" | "rotateX" | "rotateY" | "scale" | "scaleX" | "scaleY" | "shadowOffsetX" | "shadowOffsetY" | "shadowOpacity" | "shadowRadius" | "x" | "y", import("./finite.js").DesktopKeyframes>>, transition?: import("./finite.js").DesktopTransition | import("../transition.js").SpringName): import("./finite.js").DesktopAnimation;
    };
    read(property: "backgroundColor" | "borderColor" | "borderRadius" | "borderWidth" | "color" | "opacity" | "rotate" | "rotateX" | "rotateY" | "scaleX" | "scaleY" | "shadowOffsetX" | "shadowOffsetY" | "shadowOpacity" | "shadowRadius" | "x" | "y"): number;
    bind(inputs: Partial<Record<"scale" | ("backgroundColor" | "borderColor" | "borderRadius" | "borderWidth" | "color" | "opacity" | "rotate" | "rotateX" | "rotateY" | "scaleX" | "scaleY" | "shadowOffsetX" | "shadowOffsetY" | "shadowOpacity" | "shadowRadius" | "x" | "y"), {
        get(): number;
        subscribe(cb: (value: number) => void): () => void;
    }>>): () => void;
    readonly reducedMotion: boolean;
    readonly suspended: boolean;
    configure(next: DesktopMotionOptions): void;
    holdActivity(): () => void;
    suspend(): void;
    resume(): void;
    stop(selected?: readonly ("scale" | ("backgroundColor" | "borderColor" | "borderRadius" | "borderWidth" | "color" | "opacity" | "rotate" | "rotateX" | "rotateY" | "scaleX" | "scaleY" | "shadowOffsetX" | "shadowOffsetY" | "shadowOpacity" | "shadowRadius" | "x" | "y"))[] | undefined): void;
    dispose(): void;
} & {
    animate: {
        (preset: "bounce" | "fadeIn" | "fadeInDown" | "fadeInLeft" | "fadeInRight" | "fadeInUp" | "fadeOut" | "fadeOutDown" | "fadeOutLeft" | "fadeOutRight" | "fadeOutUp" | "flash" | "flipInX" | "flipInY" | "heartbeat" | "jelly" | "popIn" | "popOut" | "pulse" | "shake" | "spin" | "tada" | "wiggle" | "zoomIn" | "zoomOut" | import("../index.js").PresetRecipe, transition?: import("./finite.js").DesktopTransition & {
            haptic?: import("../haptics.js").HapticStyle | false;
        }): import("./finite.js").DesktopAnimation;
        (values: import("./finite.js").DesktopValues<LayerProperty>, transition?: (import("./finite.js").DesktopTransition & {
            haptic?: import("../haptics.js").HapticStyle | false;
        }) | import("../transition.js").SpringName): import("./finite.js").DesktopAnimation;
        (property: import("./finite.js").DesktopProperty | LayerProperty, to: number, transition?: (import("./finite.js").DesktopTransition & {
            haptic?: import("../haptics.js").HapticStyle | false;
        }) | import("../transition.js").SpringName): import("./finite.js").DesktopAnimation;
    };
};
export { scrollSource, pointerSource, layoutFrame } from './appkit-region.js';
export { stagger, sequence, viewportEnter, animateLayout, scrollValue, scrollLinked, pointerFollow, } from './region.js';
export type { DesktopRect, DesktopScrollSource, DesktopPointerSource } from './region.js';
export { motionValue, springValue, bind } from './appkit-values.js';
export { configure, reducedMotion, onReducedMotion } from './appkit-clock.js';
export { presence } from './appkit-presence.js';
export { createPreset } from '../core/preset-recipe.js';
export { interactionSurface, press } from './appkit-interaction.js';
export { motionScope, motionStates, motionBehaviors } from './appkit-scope.js';
export { drag, pan, pinch, rotate } from './appkit-gestures.js';
export { reorder, dropZones } from './appkit-lists.js';
export { haptic } from './appkit-haptic.js';
export { seekableTimeline, withTimelineCues } from './appkit-timeline.js';
export { animateSize, sharedElement, tableChanges, collectionChanges, } from './appkit-layout.js';
export { scrollHeader, bottomSheet, interactiveNavigation } from './appkit-containers.js';
export { animateText, rollTo, gradientText } from './appkit-text.js';
export { shimmer, loader, reveal, conceal, particles, confetti, } from './appkit-loading.js';
export { gradient, blur, shape, drawBatch, imageEffect, liquid, } from './appkit-surfaces.js';
export { registerNativeProperty, propertyGroup, mapKitCoordinate, mapKitCamera, sceneKitPose, sceneKitFieldOfView, sceneKitLightIntensity, sceneKitLightColor, sceneKitMaterialTransparency, sceneKitMaterialDiffuse, sceneKitMaterialEmission, } from './appkit-properties.js';
//# sourceMappingURL=appkit.d.ts.map