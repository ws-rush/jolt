import { type PanGestureEventData, type TouchGestureEventData, type View } from '@nativescript/core';
export interface TouchPrediction {
    /** Feeds a contact event; Android needs the down before any move. */
    touch(event: TouchGestureEventData): void;
    /** How far the platform predicts the finger ahead of this event, in DIPs. */
    offset(event: PanGestureEventData): {
        x: number;
        y: number;
    };
    dispose(): void;
}
/** Throws when the app binary cannot predict touches; call it before attaching anything. */
export declare function checkTouchPrediction(): void;
/**
 * Predicted touch positions from UIKit (`predictedTouches(for:)`) or androidx.input
 * (`MotionEventPredictor`). Android before 6.0 has no predictor and reports zero.
 */
export declare function touchPrediction(view: View): TouchPrediction;
//# sourceMappingURL=touch-prediction.d.ts.map