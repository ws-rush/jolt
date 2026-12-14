import type { View } from '@nativescript/core';
import type { ResolvedLayoutExit } from './core/layout-exit.js';
import type { Transition } from './transition.js';
/** Native effects shared by Core ListView and plugin adapters. */
export declare function nativeListEffects(transition: Transition): {
    capture(view: View, budget: number): {
        pixels: number;
        play: (exit: ResolvedLayoutExit) => import("./playback.js").Animation;
        dispose: () => void;
    } | undefined;
    move(view: View, x: number, y: number, enter: boolean): {
        animation: import("./playback.js").PlaybackAnimation;
        dispose(): void;
    };
};
//# sourceMappingURL=list-changes-effects.d.ts.map