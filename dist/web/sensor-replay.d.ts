import { type SensorSample, type SensorReplay, type SensorReplayOptions } from '../core/sensor-replay.js';
import type { WebSensor } from './sensors.js';
export type { SensorSample, SensorReplay, SensorReplayOptions, } from '../core/sensor-replay.js';
/** Explicit synthetic input. It never grants permission or proves hardware availability. */
export declare function replaySensor(source: WebSensor, input: readonly SensorSample[], options?: SensorReplayOptions): SensorReplay;
//# sourceMappingURL=sensor-replay.d.ts.map