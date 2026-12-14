import { type HapticStyle } from '../core/haptic.js';
export interface AppKitHapticResult {
    backend: 'feedback' | 'none';
    status: 'requested' | 'unavailable' | 'blocked' | 'disabled';
}
/** AppKit has no acknowledgement of tactile delivery. Limit requests to a
 * pressure-capable contact reported by the current input event. */
export declare function haptic(style: HapticStyle, options?: {
    view?: object;
    event?: object;
}): AppKitHapticResult;
/** Follow the presented playback time across handle pauses and scope suspension. */
export declare function arrivalFeedback(view: object, style: HapticStyle, arrival: number): {
    update(held: boolean): void;
    stop: () => void;
    finish: () => void;
};
//# sourceMappingURL=appkit-haptic.d.ts.map