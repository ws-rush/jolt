import { type DesktopMotionOptions } from './finite.js';
export type { DesktopAnimation, DesktopKeyframes, DesktopMotion, DesktopMotionOptions, DesktopOptions, DesktopOrigin, DesktopProperty, DesktopTransition, DesktopValues, } from './finite.js';
interface XamlRuntime {
    UI: {
        Xaml: {
            Markup: {
                XamlReader: {
                    Load(xml: string): any;
                };
            };
            Media: {
                TranslateTransform: new () => any;
                CompositeTransform: new () => any;
                TransformGroup: new () => any;
                Animation: {
                    Storyboard: {
                        SetTarget(timeline: unknown, target: unknown): void;
                    };
                };
            };
        };
        ViewManagement: {
            UISettings: new () => {
                AnimationsEnabled: boolean;
                AnimationsEnabledChanged?: (() => void) | null;
            };
        };
    };
}
interface XamlPoint {
    X: number;
    Y: number;
}
interface Element {
    Opacity: number;
    RenderTransform: any;
    RenderTransformOrigin?: XamlPoint;
}
export declare function windowsMotion(element: Element, windows: XamlRuntime, options?: DesktopMotionOptions): {
    target: Element;
    animate: {
        (property: "opacity" | "rotate" | "scaleX" | "scaleY" | "x" | "y", to: number, options?: import("./finite.js").DesktopTransition | import("../transition.js").SpringName): import("./finite.js").DesktopAnimation;
        (values: Partial<Record<"opacity" | "rotate" | "scale" | "scaleX" | "scaleY" | "x" | "y", import("./finite.js").DesktopKeyframes>>, transition?: import("./finite.js").DesktopTransition | import("../transition.js").SpringName): import("./finite.js").DesktopAnimation;
    };
    read(property: "opacity" | "rotate" | "scaleX" | "scaleY" | "x" | "y"): number;
    bind(inputs: Partial<Record<"scale" | ("opacity" | "rotate" | "scaleX" | "scaleY" | "x" | "y"), {
        get(): number;
        subscribe(cb: (value: number) => void): () => void;
    }>>): () => void;
    readonly reducedMotion: boolean;
    readonly suspended: boolean;
    configure(next: DesktopMotionOptions): void;
    holdActivity(): () => void;
    suspend(): void;
    resume(): void;
    stop(selected?: readonly ("scale" | ("opacity" | "rotate" | "scaleX" | "scaleY" | "x" | "y"))[] | undefined): void;
    dispose(): void;
};
export { scrollSource, pointerSource, layoutFrame } from './windows-region.js';
export { stagger, sequence, viewportEnter, animateLayout, scrollValue, scrollLinked, pointerFollow, } from './region.js';
export type { DesktopRect, DesktopScrollSource, DesktopPointerSource } from './region.js';
//# sourceMappingURL=windows.d.ts.map