import { type View } from '@nativescript/core';
export declare const probeProperties: readonly ['x', 'y', 'scaleX', 'scaleY', 'rotate', 'rotateX', 'rotateY', 'opacity'];
export interface ProbeBatch {
    rows: (number | null)[][];
    dropped: number;
    samples: number;
    sampleCpuMs: number;
    drainCpuMs: number;
    active: boolean;
}
export interface NativeProbe {
    drain(): ProbeBatch;
    dispose(): void;
}
/** Cost measurement uses a finer clock than Android's integer animation time. */
export declare function inspectorCostTime(): number;
export declare function startProbe(view: View, capacity: number, hertz: number): NativeProbe;
export declare function activeNativeProbes(): number;
//# sourceMappingURL=probe.d.ts.map