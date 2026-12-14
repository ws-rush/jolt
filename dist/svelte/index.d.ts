import { type AnimateValue, type PressValue } from '../frameworks/native-binding.js';
import type { Target } from '../types.js';
export type { AnimateValue, PressValue } from '../frameworks/native-binding.js';
/** Svelte Native action: `use:animate={'fadeInUp'}`. Receives a nativeView wrapper. */
export declare function animate(node: Target, value?: AnimateValue): {
    readonly current: import("../playback.js").PlaybackAnimation | undefined;
    update(next?: AnimateValue, replay?: boolean): import("../playback.js").PlaybackAnimation | undefined;
    destroy: () => void;
};
/** Svelte Native action: `use:press={{ scale: 0.96 }}`. */
export declare function press(node: Target, value?: PressValue): {
    update: (value?: PressValue) => void;
    destroy: () => void;
};
//# sourceMappingURL=index.d.ts.map