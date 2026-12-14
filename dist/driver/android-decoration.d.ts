import { type View } from '@nativescript/core';
import { type DecorationProperty } from '../decoration.js';
import type { PlaybackCommand } from '../playback.js';
import type { Track } from '../track.js';
interface NativeTarget {
    getValue(): number;
    setValue(value: number): void;
    isSupported(): boolean;
    acquire(): void;
    release(): void;
}
interface Handle {
    control(elapsed: number, paused: boolean, command?: PlaybackCommand): void;
    cancel(): void;
    elapsed(): number;
    target: NativeTarget;
}
export declare function syncAndroidDecoration(view: View): void;
export declare const presentedAndroidDecoration: (view: View, property: DecorationProperty) => number | undefined;
export declare function playAndroidDecoration(view: View, track: Track, onEnd: (finished?: boolean) => void): Handle;
export {};
//# sourceMappingURL=android-decoration.d.ts.map