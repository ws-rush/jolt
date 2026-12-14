/** SVG path geometry in local DIPs. No DOM or platform path API is used. */
export interface PathPoint {
    x: number;
    y: number;
}
export interface PathPose extends PathPoint {
    rotate: number;
}
type Segment = {
    point(t: number): PathPoint;
    tangent(t: number): PathPoint;
    angle?: number;
};
export interface MotionPath {
    readonly length: number;
    at(progress: number): PathPose;
}
export declare class Scanner {
    readonly text: string;
    index: number;
    private hasNumber;
    constructor(text: string);
    peek(): string | undefined;
    command(): string;
    number(flag?: boolean): number;
    error(): never;
}
/** Endpoint-to-center conversion: https://www.w3.org/TR/SVG/implnote.html#ArcConversionEndpointToCenter */
export declare function arc(a: PathPoint, b: PathPoint, rx: number, ry: number, degrees: number, large: boolean, sweep: boolean): Segment;
export declare function parsePath(data: string): MotionPath;
export {};
//# sourceMappingURL=svg-path.d.ts.map