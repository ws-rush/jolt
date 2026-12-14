import type { SensorSample } from '../core/sensor-replay.js';
export interface SensorReplaySession {
    allowed(active: boolean): void;
    dispose(): void;
}
export interface SensorReplayControl {
    now(): number;
    after(ms: number, action: () => void): () => void;
    inject(sample: SensorSample): void;
    end(): void;
}
type Driver = (session: SensorReplaySession) => SensorReplayControl;
export declare function registerSensorReplay(source: object, driver: Driver): () => boolean;
export declare function sensorReplayDriver(source: object): Driver;
export {};
//# sourceMappingURL=sensor-replay-bridge.d.ts.map