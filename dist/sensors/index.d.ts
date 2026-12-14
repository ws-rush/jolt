import { type DerivedValue } from '../motion-value.js';
import type { MotionScope } from '../motion-scope.js';
import type { SensorKind, SensorUnit, VectorSensorKind } from '../core/sensor-kinds.js';
export type { SensorKind, SensorUnit, VectorSensorKind } from '../core/sensor-kinds.js';
export type SensorStatus = 'idle' | 'starting' | 'active' | 'paused' | 'unavailable' | 'error' | 'replaying' | 'disposed';
export interface SensorOptions {
    /** Milliseconds; 'auto' requests the display interval. Hardware may deliver less often. Minimum 5 ms. */
    interval?: number | 'auto';
    /** Right-handed x right, y up, z out of the screen. Defaults to interface coordinates. */
    coordinates?: 'device' | 'interface';
    /** Decorative motion stops sampling under Reduce Motion by default. */
    reducedMotion?: 'pause' | 'continue';
    scope?: MotionScope;
    /** Availability/lifecycle boundaries only. Never a callback for every reading. */
    onStatus?: (status: SensorStatus) => void;
}
export interface SensorSnapshot {
    status: SensorStatus;
    available: boolean;
    error: string | null;
    /** Origin of retained values; stays replay until an actual device event is committed. */
    sampleSource: 'device-event' | 'replay' | 'none';
    /** Device milliseconds since boot, or relative replay time; inspect sampleSource. */
    timestamp: number | null;
    samples: number;
    frames: number;
    callbacks: number;
    processingMs: number;
    interval: number;
    values: number[];
}
interface SensorBase {
    readonly kind: SensorKind;
    readonly unit: SensorUnit;
    readonly status: SensorStatus;
    readonly available: boolean;
    readonly paused: boolean;
    readonly disposed: boolean;
    /** Read on demand; installs no JS polling. Rotation values are radians, then quaternion xyzw. */
    snapshot(): SensorSnapshot;
    pause(): void;
    play(): void;
    dispose(): void;
}
export interface RotationSensor extends SensorBase {
    readonly kind: 'rotation';
    /** Relative extrinsic XYZ angles (equivalently intrinsic ZYX), radians. Map to degrees for Jolt rotation. */
    readonly x: DerivedValue;
    readonly y: DerivedValue;
    readonly z: DerivedValue;
    /** Unit quaternion xyzw; prefer quaternion interpolation for full rotations. */
    readonly quaternion: Readonly<{
        x: DerivedValue;
        y: DerivedValue;
        z: DerivedValue;
        w: DerivedValue;
    }>;
    /** Set the current device pose as the identity rotation at the next reading. */
    recenter(): void;
}
export interface GravitySensor extends SensorBase {
    readonly kind: 'gravity';
    /** Downward gravitational acceleration in m/s²; a flat, face-up phone reports z ≈ -9.80665. */
    readonly x: DerivedValue;
    readonly y: DerivedValue;
    readonly z: DerivedValue;
}
/**
 * acceleration: proper acceleration, including the support force against gravity;
 * a stationary face-up phone reports z ≈ +9.80665 m/s².
 * linearAcceleration: physical acceleration excluding gravity, positive along the axis.
 * gyroscope: right-handed angular velocity in rad/s; magneticField: field vector in µT.
 * Magnetic field is not a compass heading or a calibrated north/accuracy guarantee.
 */
export interface VectorSensor<K extends VectorSensorKind = VectorSensorKind> extends SensorBase {
    readonly kind: K;
    readonly x: DerivedValue;
    readonly y: DerivedValue;
    readonly z: DerivedValue;
}
export type Sensor = RotationSensor | GravitySensor | VectorSensor;
export declare function sensor(kind: 'rotation', options?: SensorOptions): RotationSensor;
export declare function sensor(kind: 'gravity', options?: SensorOptions): GravitySensor;
export declare function sensor<K extends VectorSensorKind>(kind: K, options?: SensorOptions): VectorSensor<K>;
export declare function sensor(kind: SensorKind, options?: SensorOptions): Sensor;
//# sourceMappingURL=index.d.ts.map