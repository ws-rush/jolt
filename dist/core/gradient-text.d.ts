/** Plain text paint shared by native glyph masks and browser text clipping. */
export interface GradientTextDefinition<Color = string> {
    colors: readonly Color[];
    stops?: readonly number[];
    /** Degrees clockwise from left-to-right. */
    angle?: number;
    sheen?: {
        color?: Color;
        width?: number;
        direction?: 'left' | 'right';
    };
}
export interface TextPaint {
    colors: number[];
    stops: number[];
    angle: number;
    sheen: number;
    width: number;
}
export declare function resolveGradientText<Color>(options: GradientTextDefinition<Color>, parse: (color: Color) => number): {
    paint: TextPaint;
    direction: "left" | "right";
};
//# sourceMappingURL=gradient-text.d.ts.map