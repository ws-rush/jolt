import type { SensorReplay, SensorReplayOptions } from '../core/sensor-replay.js';
interface ReplayState {
    time: number;
    duration: number;
    paused: boolean;
    finished: boolean | null;
}
/** Native clocks deliver samples. JS only bridges explicit controls and completion. */
export interface NativeReplayControl {
    begin(trace: string, manual: boolean): void;
    state(): ReplayState;
    advance(milliseconds: number): void;
    pause(): void;
    play(): void;
    stop(): void;
}
export declare function nativeSensorReplays(control: NativeReplayControl): {
    refresh(): void;
    dispose(): void;
    replay(trace: string, options: SensorReplayOptions): SensorReplay;
};
export {};
//# sourceMappingURL=replay.d.ts.map