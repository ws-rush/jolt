import { View } from '@nativescript/core';
export type SizeAxis = 'width' | 'height';
export type SizeValue = number | 'auto';
export type SizeValues = Partial<Record<SizeAxis, SizeValue>>;
export type SizePixels = Record<SizeAxis, number>;
/** One live tree: speculative measurement never lays out or duplicates its views. */
export declare function sizeLayout(view: View, axes: readonly SizeAxis[], replacing?: readonly SizeAxis[], read?: () => SizePixels): {
    read: () => SizePixels;
    write: (values: SizeValues) => void;
    ready(): boolean;
    measure(destination: SizeValues): SizePixels;
    /** Flush the restored/current declarations before any draw can see probe measurements. */
    layout(): void;
    commit(values?: SizeValues): void;
    watch(takeover: () => void): void;
    dispose(): void;
};
export declare function dimension(value: unknown, label: string): asserts value is SizeValue;
//# sourceMappingURL=size-layout.d.ts.map