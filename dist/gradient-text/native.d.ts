import { type Label } from '@nativescript/core';
import type { Track } from '../track.js';
import type { TextPaint } from '../core/gradient-text.js';
export type { TextPaint } from '../core/gradient-text.js';
export interface TextPainter {
    refresh(): void;
    play(track: Track): void;
    control(time: number, paused: boolean): void;
    stop(): void;
    dispose(): void;
    bytes(): number;
}
type Factory = (label: Label, paint: TextPaint) => TextPainter;
export declare function setTextPainterFactory(factory?: Factory): void;
export declare const createTextPainter: Factory;
//# sourceMappingURL=native.d.ts.map