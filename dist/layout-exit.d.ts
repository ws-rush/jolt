import { type View } from '@nativescript/core';
import { type Flight } from './shared-layout/native.js';
import { type Transition } from './transition.js';
import type { ResolvedLayoutExit } from './core/layout-exit.js';
import type { Animation } from './engine.js';
export interface ExitCapture {
    pixels(): number;
    play(exit: ResolvedLayoutExit, transition: Transition): Animation;
    dispose(): void;
}
declare let factory: ((view: View, budget: number) => Flight | undefined) | undefined;
/** Test adapter; production uses the same bounded native snapshot implementation as shared transitions. */
export declare function setExitCaptureDriver(value?: typeof factory): void;
export declare function requireExitCapture(): void;
export declare function captureExit(view: View, budget: number): ExitCapture | undefined;
/** Scoped to this host and layout pass. Capture immediately before Core unloads/tears down a removed view. */
export declare function watchRemovals(host: View, remove: (view: View) => void): () => void;
export {};
//# sourceMappingURL=layout-exit.d.ts.map