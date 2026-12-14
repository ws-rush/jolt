/** Absolute M/L/C/Q/Z commands, shared by both native renderers. */
export interface ShapePath {
    commands: string;
    points: number[];
    contours: number;
}
export declare function shapePath(d: string, allowEmpty?: boolean): ShapePath;
export declare function compatible(a: ShapePath, b: ShapePath): void;
export declare function pathString(path: ShapePath): string;
//# sourceMappingURL=shape-path.d.ts.map