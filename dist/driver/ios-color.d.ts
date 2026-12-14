import { type View } from '@nativescript/core';
import { type ColorProperty } from '../color.js';
import type { Track } from '../track.js';
interface ColorHandle {
    elapsed(): number;
    control(elapsed: number, paused: boolean): void;
    stop(): void;
    presented(): number | undefined;
}
export declare function presentedIOSColor(view: View, property: ColorProperty): number | undefined;
/** Glyph entrances and color masks cannot own the same UILabel paint at once. */
export declare function stopIOSColorText(view: View): void;
/** Core Animation paints a solid layer through an exact UILabel alpha mask. */
export declare function playIOSColor(view: View, track: Track, startedAt: number, onEnd: (finished?: boolean) => void): ColorHandle;
export {};
//# sourceMappingURL=ios-color.d.ts.map