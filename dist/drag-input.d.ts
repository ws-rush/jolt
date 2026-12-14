import { type PanGestureEventData, type TouchGestureEventData, type View } from '@nativescript/core';
/**
 * Android's raw coordinates avoid feedback from translating the touched view. UIKit counts
 * a pan's translation from where it recognized the pan, so on iOS the distance moved
 * since touch-down is added back and the grabbed point stays under the finger.
 */
export declare class DragInput {
    private samples;
    private lastMoved;
    private pressed?;
    private lead;
    reset(): void;
    touch(event: TouchGestureEventData, view: View): void;
    read(event: PanGestureEventData, view: View): {
        x: number;
        y: number;
        velocityX: number;
        velocityY: number;
        cancelled: boolean;
    };
}
//# sourceMappingURL=drag-input.d.ts.map