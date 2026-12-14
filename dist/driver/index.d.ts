import { type View } from '@nativescript/core';
import type { Driver as MotionDriver } from '../core/driver.js';
export type { LayoutFrame } from '../core/driver.js';
export type Driver = MotionDriver<View>;
export declare function after(ms: number, callback: () => void): () => void;
export declare function getDriver(): Driver;
export declare function setDriver(next: Driver | undefined): void;
//# sourceMappingURL=index.d.ts.map