import { type DropOptions, type DropZones } from '../core/drop.js';
import { type WebDrag, type WebDragOptions } from './drag.js';
import { type InteractionHost } from './interaction.js';
export type { DropEvent, DropMoveEvent, DropPadding, DropRect, DropTarget, DropZones, DropEffect, } from '../core/drop.js';
export interface WebDropZoneOptions extends DropOptions<HTMLElement> {
    drag?: Omit<WebDragOptions, 'onStart' | 'onMove' | 'onRelease' | 'onCancel' | 'onSettle' | 'value'>;
}
export declare function createDropZones(source: HTMLElement, options: WebDropZoneOptions, host: InteractionHost, drag: (source: HTMLElement, options: WebDragOptions) => WebDrag, flushSource: () => void): DropZones;
//# sourceMappingURL=drop-zones.d.ts.map