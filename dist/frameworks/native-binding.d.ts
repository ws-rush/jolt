import type { AnimateOptions, Keyframes, Target } from '../types.js';
import type { PlaybackAnimation } from '../core/playback.js';
import type { PresetName } from '../presets.js';
import type { SpringName } from '../transition.js';
export type AnimateValue = PresetName | Keyframes | readonly [PresetName | Keyframes, (AnimateOptions | SpringName)?];
export type PressValue = Keyframes | readonly [Keyframes, (AnimateOptions | SpringName)?];
/** Shared native ownership; each framework only supplies mount/update/disposal. */
export declare function animateBinding(target: Target, initial?: AnimateValue): {
    readonly current: PlaybackAnimation | undefined;
    update(next?: AnimateValue, replay?: boolean): PlaybackAnimation | undefined;
    destroy: () => void;
};
export declare function pressBinding(target: Target, initial?: PressValue): {
    update: (value?: PressValue) => void;
    destroy: () => void;
};
//# sourceMappingURL=native-binding.d.ts.map