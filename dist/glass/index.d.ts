import { GridLayout, type ViewBase } from '@nativescript/core';
import { type ColorValue } from '../color.js';
export type GlassBackend = 'liquid-glass' | 'blur' | 'none';
export type GlassStyle = 'regular' | 'clear';
export type GlassFallback = 'blur' | 'none';
export type GlassRadius = number | 'capsule';
/** Runtime capability, including the NativeScript metadata built into the app. */
export declare function supportsLiquidGlass(): boolean;
/** Shared native child routing. UIKit effect content belongs inside contentView. */
declare abstract class GlassLayout extends GridLayout {
    private materialUnloaded;
    protected abstract configureMaterial(): void;
    protected get materialView(): UIVisualEffectView | undefined;
    createNativeView(): Object;
    initNativeView(): void;
    onLoaded(): void;
    onUnloaded(): void;
    disposeNativeView(): void;
    _addViewToNativeVisualTree(child: ViewBase, atIndex?: number): boolean;
    _removeViewFromNativeVisualTree(child: ViewBase): void;
}
/** GridLayout whose direct GlassView children share the native iOS 26 glass renderer. */
export declare class GlassContainer extends GlassLayout {
    private spacing;
    /** Distance in DIPs at which nearby native glass elements begin to blend. */
    get glassSpacing(): number;
    set glassSpacing(value: number | string);
    get glassBackend(): GlassBackend;
    protected configureMaterial(): void;
}
/** A regular NativeScript GridLayout with native glass behind its content. */
export declare class GlassView extends GlassLayout {
    private materialStyle;
    private fallback;
    private radius;
    private tint?;
    private interactive;
    get glassStyle(): GlassStyle;
    set glassStyle(value: GlassStyle);
    get glassFallback(): GlassFallback;
    set glassFallback(value: GlassFallback);
    get glassRadius(): GlassRadius;
    set glassRadius(value: GlassRadius | string);
    get glassTint(): number | undefined;
    set glassTint(value: ColorValue | undefined | null);
    get glassInteractive(): boolean;
    set glassInteractive(value: boolean | string);
    get glassBackend(): GlassBackend;
    protected configureMaterial(): void;
    private updateFallbackCorners;
    _redrawNativeBackground(value: any): void;
    onLayout(left: number, top: number, right: number, bottom: number): void;
}
export {};
//# sourceMappingURL=index.d.ts.map