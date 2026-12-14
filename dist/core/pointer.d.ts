export interface PointerCoordinatesOptions {
    axis?: 'x' | 'y' | 'both';
    coordinates?: 'normalized' | 'pixels';
    range?: {
        x?: readonly [number, number];
        y?: readonly [number, number];
    };
    rest?: {
        x?: number;
        y?: number;
    };
    disabled?: boolean;
}
export declare function resolvePointerOptions(input: PointerCoordinatesOptions): {
    axis: "both" | "x" | "y";
    coordinates: "pixels" | "normalized";
    range: {
        x: number[] | undefined;
        y: number[] | undefined;
    };
    rest: {
        x: number;
        y: number;
    };
    disabled: boolean;
};
/** Center-origin coordinates. Native supplies local DIPs; Web supplies viewport CSS pixels. */
export declare function pointerPoint(x: number, y: number, width: number, height: number, options: ReturnType<typeof resolvePointerOptions>): {
    x: number;
    y: number;
} | undefined;
//# sourceMappingURL=pointer.d.ts.map