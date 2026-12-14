import { type SpringValue } from '../motion-value.js';
import type { SensorReplay, SensorReplayOptions } from '../core/sensor-replay.js';
import type { SensorKind, SensorSnapshot } from './index.js';
export interface SensorDriver {
    enabled(active: boolean, paused: boolean): void;
    snapshot(): SensorSnapshot;
    recenter(): void;
    replay(trace: string, options: SensorReplayOptions): SensorReplay;
    dispose(): void;
}
export declare function rememberSensorDriver(source: object, driver: SensorDriver): void;
export declare function sensorDriver(source: {
    disposed: boolean;
}): SensorDriver;
export type SensorFactory = (kind: SensorKind, options: {
    interval: number;
    coordinates: string;
}, nodes: readonly SpringValue[], changed: () => void) => SensorDriver;
export declare function setSensorFactory(factory: SensorFactory | undefined): void;
export declare const createSensorDriver: SensorFactory;
//# sourceMappingURL=native.d.ts.map