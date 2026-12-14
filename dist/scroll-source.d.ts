import { type View } from '@nativescript/core';
import { type LiveNode } from './live-spring-driver.js';
export interface NativeScrollSource {
    enabled(value: boolean): void;
    observe(value: boolean): void;
    refresh(): void;
    profile?(enabled: boolean): void;
    snapshot(): {
        offset: number;
        updates: number;
        callbacks: number;
    };
    dispose(): void;
}
export type NativeScrollFactory = (view: View, node: LiveNode, axis: 'x' | 'y', rowHeight: number, changed: () => void) => NativeScrollSource;
export declare function setScrollSourceDriver(driver?: NativeScrollFactory): void;
export declare function nativeScrollAvailable(): boolean;
export declare const createNativeScrollSource: NativeScrollFactory;
//# sourceMappingURL=scroll-source.d.ts.map