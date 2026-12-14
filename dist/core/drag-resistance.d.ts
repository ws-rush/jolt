/** Bounded resistance; coordinates and the resistance length are DIPs. */
export declare function resistDrag(value: number, bounds: readonly [number, number], length: number): number;
/** Recover the finger-space origin when grabbing an already rubberbanded pose. */
export declare function resumeDrag(value: number, bounds: readonly [number, number], length: number): {
    origin: number;
    length: number;
};
//# sourceMappingURL=drag-resistance.d.ts.map