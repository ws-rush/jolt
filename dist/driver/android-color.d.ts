import type { View } from '@nativescript/core';
import { type ColorProperty } from '../color.js';
import type { PlaybackCommand } from '../playback.js';
import type { Track } from '../track.js';
interface NativeTarget {
    getColor(): number;
    setColor(value: number): void;
    isSupported(): boolean;
}
interface ColorHandle {
    control(elapsed: number, paused: boolean, command?: PlaybackCommand): void;
    cancel(): void;
    elapsed(): number;
    target: NativeTarget;
}
export declare function syncAndroidColor(view: View): void;
export declare function presentedAndroidColor(view: View, property: ColorProperty): number;
export declare function playAndroidColor(view: View, track: Track, onEnd: (finished?: boolean) => void): ColorHandle;
export {};
//# sourceMappingURL=android-color.d.ts.map