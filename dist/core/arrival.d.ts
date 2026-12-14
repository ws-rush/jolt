import type { Animation } from './playback.js';
/** Internal forecast for starting a timeline step before another one arrives. */
export interface ArrivalTiming {
    read(): {
        remaining: number | undefined;
        paused: boolean;
        arrived: boolean;
    };
    subscribe(callback: () => void): () => void;
}
export declare function arrivalTimingOf(animation: Animation): ArrivalTiming | undefined;
export declare function setArrivalTiming(animation: Animation, timing: ArrivalTiming): void;
/**
 * Resolves once the animation looks done, which for a spring is well before
 * `finished`. Sequences move on to the next step then.
 */
export declare function arrivalOf(animation: Animation): Promise<unknown>;
export declare function setArrival(animation: Animation, arrival: Promise<unknown>): void;
//# sourceMappingURL=arrival.d.ts.map