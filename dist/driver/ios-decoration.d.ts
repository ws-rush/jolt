import type { View } from '@nativescript/core';
import { type DecorationProperty } from '../decoration.js';
import type { Track } from '../track.js';
interface Handle {
    elapsed(): number;
    control(elapsed: number, paused: boolean): void;
    track: Track;
    stop(): void;
    presented(): number | undefined;
    attach(): void;
}
export declare function syncIOSDecoration(view: View, excluding?: string): void;
export declare const presentedIOSDecoration: (view: View, property: DecorationProperty) => number | undefined;
/** Animate Core's uniform border and its separate outer-shadow layers. */
export declare function playIOSDecoration(view: View, track: Track, startedAt: number, onEnd: (finished?: boolean) => void): Handle;
export {};
//# sourceMappingURL=ios-decoration.d.ts.map