/** A bounded exit for a static presentation copy. Angles/3D/layout resizing remain on ordinary animations. */
export type LayoutExit = false | 'fadeOut' | {
    opacity?: number;
    x?: number;
    y?: number;
    scale?: number;
};
export interface ResolvedLayoutExit {
    opacity: number;
    x: number;
    y: number;
    scale: number;
}
export declare function layoutExit(input: LayoutExit | undefined): ResolvedLayoutExit | undefined;
export declare function exitBudget(value?: number): number;
//# sourceMappingURL=layout-exit.d.ts.map