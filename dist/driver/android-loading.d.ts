import type { View } from '@nativescript/core';
import type { EffectSource } from '../effect-handle.js';
type Layer = org.rafaelaugusto.jolt.LoopLayer;
/** Internal diagnostic seam for native conformance, not a public animation API. */
export declare function currentAndroidLoop(view: View): org.rafaelaugusto.jolt.LoopLayer | undefined;
export declare function androidLoopAvailable(name: 'ShimmerMask' | 'LoaderLayer'): boolean;
/** Keeps one native looping layer on the view while it is loaded, attached and sized. */
export declare function androidLoop(view: View, owners: WeakMap<View, () => void>, create: (native: android.view.View) => Layer): EffectSource;
export {};
//# sourceMappingURL=android-loading.d.ts.map