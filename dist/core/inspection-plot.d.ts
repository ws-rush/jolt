export type PlotEvent = 'start' | 'replace' | 'pause' | 'play' | 'stop' | 'complete' | 'seek';
export interface PlotSample {
    at: number;
    expected: number | null;
    observed: number | null;
    event?: PlotEvent;
}
export declare function validatePlotSample(sample: PlotSample): void;
/** Bounded portable SVG. Missing observations break the line; they are never interpolated. */
export declare function inspectorPlot(samples: readonly PlotSample[]): string;
//# sourceMappingURL=inspection-plot.d.ts.map