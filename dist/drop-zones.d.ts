import { type View } from '@nativescript/core';
import { type DragOptions } from './drag.js';
import { type DropOptions, type DropZones } from './core/drop.js';
import type { Target } from './types.js';
export type { DropEvent, DropMoveEvent, DropPadding, DropRect, DropTarget, DropZones, DropEffect, } from './core/drop.js';
export interface DropZoneOptions extends DropOptions<View> {
    drag?: Omit<DragOptions, 'onStart' | 'onMove' | 'onRelease' | 'onCancel' | 'onSettle'>;
}
/** An in-app drop coordinator. OS file import and cross-window dragging are separate. */
export declare function dropZones(target: Target, options: DropZoneOptions): DropZones;
//# sourceMappingURL=drop-zones.d.ts.map