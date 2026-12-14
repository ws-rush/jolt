import type { MotionDocument } from '../core/description.js';
import { type SheetGeometry } from '../core/sheet-geometry.js';
import type { WebBottomSheet, WebBottomSheetOptions } from './bottom-sheet.js';
import type { ScrollSheetHost } from './platform-host.js';
import { type ScrollRealm } from './scroll-snap.js';
import { type sheetSetup } from './sheet-setup.js';
/** Native scrolling replaces the gestures only where nothing else lives in the host. */
export declare function scrollSheetAvailable(panel: HTMLElement, options: WebBottomSheetOptions, view: ScrollRealm): boolean;
/**
 * The sheet as an interaction description (#630): a vertical pan that drags the panel
 * between its stops, the closed position as one more stop when the sheet can close, and
 * the backdrop fading with the visible height.
 */
export declare function sheetDescription(geometry: SheetGeometry, opacity: number, dismissible: boolean): MotionDocument;
export declare function createScrollSheet(panel: HTMLElement, options: WebBottomSheetOptions, host: ScrollSheetHost, setup: ReturnType<typeof sheetSetup>): WebBottomSheet;
//# sourceMappingURL=scroll-sheet.d.ts.map