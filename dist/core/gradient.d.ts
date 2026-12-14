/** Renderer-independent gradient geometry; colors are premultiplied ARGB values. */
export interface GradientFrame {
    colors: number[];
    stops: number[];
    angle: number;
    x: number;
    y: number;
    radius: number;
}
export type GradientComponent = 'angle' | 'x' | 'y' | 'radius' | `color:${number}` | `stop:${number}`;
export declare function cloneFrame(frame: GradientFrame): GradientFrame;
export declare function put(frame: GradientFrame, key: GradientComponent, value: number): void;
export declare function take(frame: GradientFrame, key: GradientComponent): number;
/** Project overshooting stops without reordering color identities. */
export declare function projectGradient(frame: GradientFrame): GradientFrame;
//# sourceMappingURL=gradient.d.ts.map