export interface NumericMapOptions {
    clamp?: boolean;
}
/** A bounded piecewise linear map. At an interior knot, use the left derivative. */
export declare function numericMap(input: readonly number[], output: readonly number[], options?: NumericMapOptions): {
    sample: (value: number) => {
        value: any;
        slope: number;
    };
    input: readonly number[];
    output: readonly number[];
    clamp: boolean;
};
//# sourceMappingURL=numeric-map.d.ts.map