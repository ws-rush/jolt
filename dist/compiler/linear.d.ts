/** Progress a compiled `linear()` easing may drift from the runtime's between kept stops. */
export declare const LINEAR_TOLERANCE = 0.0005;
/**
 * The same CSS `linear()` easing with only the stops needed to stay within `tolerance`
 * of every original stop. Other easings are returned unchanged.
 */
export declare function simplifyLinear(easing: string, tolerance?: number): string;
//# sourceMappingURL=linear.d.ts.map