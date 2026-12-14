import type { Sensor } from '../sensors/index.js';
import { type SensorSample, type SensorReplay, type SensorReplayOptions } from '../core/sensor-replay.js';
export type { SensorSample, SensorReplay, SensorReplayOptions, } from '../core/sensor-replay.js';
/** Play finite test inputs through the native sensor pipeline; hardware is detached during playback. */
export declare function replaySensor(source: Sensor, samples: readonly SensorSample[], options?: SensorReplayOptions): SensorReplay;
//# sourceMappingURL=sensors.d.ts.map