/**
 * Durations and geometry of the loading effects, shared by the NativeScript, Web and
 * SwiftUI adapters. Lengths are DIPs, CSS px or points; times are milliseconds.
 */
export type LoaderStyle = 'dots' | 'bars' | 'ring';
export interface LoaderKind {
    /** Copies drawn by one source item. */
    readonly count: number;
    /** Item width and height as fractions of the loader's side. */
    readonly width: number;
    readonly height: number;
    /** Each copy starts `duration / stagger` after the previous one. */
    readonly stagger: number;
    readonly property: 'scale' | 'scaleY' | 'opacity';
    /** Keyframes of the animated property, linear between `times` (fractions of a cycle). */
    readonly values: readonly number[];
    readonly times: readonly number[];
    /** Item opacity when the property is not animated, including under reduced motion. */
    readonly rest: number;
}
export declare const shimmerDefinition: {
    readonly duration: 1500;
    /** Web and SwiftUI: a white band painted over the content. */
    readonly highlight: {
        /** CSS degrees: 90 runs left to right. */
        readonly angle: 100;
        /** Percent positions of the band's stops. */
        readonly stops: readonly [15, 50, 85];
        /** White opacity at each stop. */
        readonly opacity: readonly [0, 0.55, 0];
        /** Horizontal travel in widths of the view, from the first to the last frame. */
        readonly travel: readonly [-1, 1];
    };
    /** NativeScript iOS: a mask three widths wide dims the content outside the band. */
    readonly mask: {
        readonly opacity: 0.35;
        readonly from: readonly [0, 0.125, 0.25];
        readonly to: readonly [0.75, 0.875, 1];
    };
};
export declare const loaderDefinition: {
    readonly style: LoaderStyle;
    readonly color: "#71717a";
    /** Maximum side, fitted inside the target. */
    readonly size: 48;
    readonly duration: 1200;
    readonly kinds: {
        dots: {
            count: number;
            width: number;
            height: number;
            stagger: number;
            property: "scale";
            values: number[];
            times: number[];
            rest: number;
        };
        bars: {
            count: number;
            width: number;
            height: number;
            stagger: number;
            property: "scaleY";
            values: number[];
            times: number[];
            rest: number;
        };
        ring: {
            count: number;
            width: number;
            height: number;
            stagger: number;
            property: "opacity";
            values: number[];
            times: number[];
            rest: number;
        };
    };
    /** The Web draws CSS boxes instead: percent sizes of the box and an eased pulse. */
    readonly css: {
        readonly dots: {
            readonly width: 20;
            readonly height: 20;
            readonly radius: "50%";
        };
        readonly bars: {
            readonly width: 12;
            readonly height: 65;
            readonly radius: "3px";
        };
        readonly ring: {
            readonly diameter: 75;
            readonly border: 3;
        };
        readonly pulse: 0.45;
        readonly stagger: 7;
        readonly ease: "ease-in-out";
    };
};
export declare const revealDefinition: {
    readonly duration: 400;
    readonly ease: "easeInOut";
};
export interface LoaderItem {
    /** Centre in the loader's square, from its top-left corner. */
    x: number;
    y: number;
    width: number;
    height: number;
    /** Degrees clockwise around the square's centre. */
    rotate: number;
    scaleX: number;
    scaleY: number;
    opacity: number;
}
/**
 * Every copy of a loader drawn in a `size` square. Without `elapsed`, the static pose
 * shown under reduced motion. Copy `i` runs `i * duration / stagger` behind the first.
 */
export declare function loaderItems(style: LoaderStyle, size: number, elapsed?: number, duration?: number): LoaderItem[];
/** Horizontal offset of the shimmer band, in widths of the view. */
export declare function shimmerOffset(elapsed: number, duration?: number): number;
/** The radius that reaches the farthest corner of a box from `x`, `y`. */
export declare function revealRadius(width: number, height: number, x: number, y: number): number;
//# sourceMappingURL=loading.d.ts.map