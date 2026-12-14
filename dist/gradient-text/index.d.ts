import { type GradientTextDefinition } from '../core/gradient-text.js';
import { type ColorValue } from '../color.js';
import { type Transition } from '../transition.js';
import type { Target } from '../types.js';
import type { PlaybackAnimation } from '../playback.js';
export interface GradientTextOptions extends GradientTextDefinition<ColorValue> {
}
export interface GradientText {
    readonly disposed: boolean;
    readonly suspended: boolean;
    /** A native band clipped by cached glyphs. Stops preserve the static gradient fill. */
    play(transition?: Transition): PlaybackAnimation;
    suspend(): void;
    resume(): void;
    stop(): void;
    refresh(): void;
    snapshot(): {
        attached: boolean;
        maskBytes: number;
        playing: boolean;
    };
    dispose(): void;
}
/** Plain native Label text, including multiline shaping. Formatted spans remain outside this API. */
export declare function gradientText(target: Target, options: GradientTextOptions): GradientText;
//# sourceMappingURL=index.d.ts.map