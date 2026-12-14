import { type SensorKind } from './sensor-kinds.js';
/** Canonical, explicitly synthetic input; timestamps are relative milliseconds. */
export interface SensorSample {
    time: number;
    /** Quaternion xyzw for rotation; canonical device-coordinate xyz for vectors. */
    values: readonly number[];
    orientation?: 0 | 90 | 180 | 270;
}
export interface SensorReplayOptions {
    manual?: boolean;
}
export interface SensorReplay {
    readonly finished: Promise<boolean>;
    readonly paused: boolean;
    readonly disposed: boolean;
    readonly time: number;
    readonly duration: number;
    /** Manual mode only; monotonic relative time. No simulated intermediate hardware readings. */
    advanceTo(milliseconds: number): void;
    pause(): void;
    play(): void;
    stop(): void;
    dispose(): void;
}
export declare function validateSensorSamples(kind: SensorKind, samples: readonly SensorSample[]): SensorSample[];
//# sourceMappingURL=sensor-replay.d.ts.map