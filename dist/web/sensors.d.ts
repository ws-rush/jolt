import { type SensorKind, type VectorSensorKind, type SensorUnit } from '../core/sensor-kinds.js';
import type { PlatformHost } from './platform-host.js';
import { NumericValue, type WebReadableValue } from './value.js';
import type { WebInteraction } from './interaction.js';
export type WebSensorKind = SensorKind;
export type WebSensorStatus = 'idle' | 'permission-required' | 'starting' | 'active' | 'paused' | 'unavailable' | 'denied' | 'disposed';
export interface WebSensorOptions {
    interval?: number | 'auto';
    coordinates?: 'device' | 'interface';
    reducedMotion?: 'pause' | 'continue';
    onStatus?: (status: WebSensorStatus) => void;
}
export interface WebSensor extends WebInteraction {
    readonly kind: WebSensorKind;
    readonly unit: SensorUnit;
    readonly status: WebSensorStatus;
    /** True only after a valid reading, never inferred from the presence of an API. */
    readonly available: boolean;
    readonly x: WebReadableValue;
    readonly y: WebReadableValue;
    readonly z: WebReadableValue;
    /** Call directly from a user gesture. Never prompts during construction/resume. */
    requestPermission(): Promise<'granted' | 'denied' | 'unavailable'>;
    snapshot(): {
        unit: SensorUnit;
        status: WebSensorStatus;
        available: boolean;
        timestamp: number | null;
        samples: number;
        values: number[];
        reason?: string;
        backend: 'device-orientation' | 'device-motion' | 'replay' | 'none';
        /** Describes the retained values, including after a replay has finished. */
        sampleSource: 'device-event' | 'replay' | 'none';
    };
}
export interface WebRotationSensor extends WebSensor {
    readonly kind: 'rotation';
    /** Relative XYZ radians and normalized Hamilton quaternion xyzw. */
    readonly quaternion: Readonly<{
        x: WebReadableValue;
        y: WebReadableValue;
        z: WebReadableValue;
        w: WebReadableValue;
    }>;
    recenter(): void;
}
export interface WebVectorSensor<K extends VectorSensorKind = VectorSensorKind> extends WebSensor {
    readonly kind: K;
}
export interface WebGravitySensor extends WebVectorSensor<'gravity'> {
}
export declare class SensorValueNode extends NumericValue {
    demand?: (active: boolean) => void;
    protected demandChanged(): void;
    dispose(): void;
}
type Q = [number, number, number, number];
export declare const multiply: (a: Q, b: Q) => Q;
export declare function orientationQuaternion(alpha: number, beta: number, gamma: number): Q;
export declare function interfaceVector(v: readonly number[], degrees: number): number[];
export declare function rotationValues(q: Q, degrees: number, previous: readonly number[]): number[];
/** DeviceMotion vectors follow the native contract: m/s², downward gravity, radians/s. */
export declare function motionVector(kind: Exclude<WebSensorKind, 'rotation'>, event: DeviceMotionEvent): number[] | undefined;
export declare function createSensor(kind: WebSensorKind, options: WebSensorOptions, host: PlatformHost, makeValue: (initial: number) => {
    node: SensorValueNode;
    value: WebReadableValue;
}): WebRotationSensor | WebVectorSensor;
export {};
//# sourceMappingURL=sensors.d.ts.map