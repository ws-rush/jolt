export type SheetSnap = number | `${number}%` | 'content';
/**
 * What moved or closed a sheet: a touch or pointer `drag`, a `backdrop` tap, `back` (Android
 * back, Escape), an `accessibility` action on the handle, or a `program` call.
 */
export type SheetChangeCause = 'drag' | 'backdrop' | 'back' | 'accessibility' | 'program';
export interface SheetStop {
    point: SheetSnap;
    height: number;
    y: number;
}
export interface SheetGeometry {
    height: number;
    closedY: number;
    top: number;
    /** How far the panel extends below the usable area, under a home indicator the keyboard does not cover. */
    extension: number;
    stops: SheetStop[];
}
export declare function validateSnaps(points: readonly SheetSnap[]): void;
/**
 * Keyboard overlap is relative to the host, so adjustResize is not subtracted twice.
 * The panel extends under the bottom inset only when its host lets it reach that edge.
 */
export declare function sheetGeometry(points: readonly SheetSnap[], hostHeight: number, hostBottom: number, windowHeight: number, keyboardHeight: number, safeTop: number, safeBottom: number, contentHeight: number, extendable?: boolean): SheetGeometry;
/** Projection selects a stop; the native spring retains the actual release velocity. */
export declare function releaseStop(geometry: SheetGeometry, y: number, velocity: number, dismissible: boolean): SheetStop | undefined;
//# sourceMappingURL=sheet-geometry.d.ts.map