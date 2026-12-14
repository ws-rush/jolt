import { type RefObject } from 'react';
import { type AnimateValue, type PressValue } from '../frameworks/native-binding.js';
import type { Target } from '../types.js';
export type { AnimateValue, PressValue } from '../frameworks/native-binding.js';
/** React NativeScript ref hook. Reconciles ref replacements after every commit. */
export declare function useAnimate<T extends Target>(ref: RefObject<T | null>, value?: AnimateValue): (animation: AnimateValue) => import("../playback.js").PlaybackAnimation | undefined;
export declare function usePress<T extends Target>(ref: RefObject<T | null>, value?: PressValue): void;
//# sourceMappingURL=index.d.ts.map