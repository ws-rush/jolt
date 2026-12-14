export type ColorProperty = 'backgroundColor' | 'borderColor' | 'color';
export declare const isColorProperty: (property: string) => property is ColorProperty;
/** Premultiplied OKLab interpolation, clipped to the sRGB output gamut. */
export declare function colorMixer(from: number, to: number): (progress: number) => number;
//# sourceMappingURL=color.d.ts.map