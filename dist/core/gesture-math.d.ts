export interface ContactPoint {
    x: number;
    y: number;
}
export declare function contactGeometry(points: readonly ContactPoint[]): {
    x: number;
    y: number;
    distance: number;
    angle: number;
};
export declare function angleDelta(next: number, previous: number): number;
export declare const constrain: (value: number, min: number, max: number) => number;
/** Finger delta is consumed exactly once. Positive panel motion collapses it. */
export declare function consumeScroll(delta: number, panel: number, bounds: readonly [number, number], offsets: readonly {
    position: number;
    max: number;
}[]): {
    panel: number;
    scroll: number[];
    remaining: number;
};
//# sourceMappingURL=gesture-math.d.ts.map