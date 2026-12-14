/** Canonical sensor names shared by native drivers and browser adapters. */
export declare const sensorKinds: readonly ["rotation", "gravity", "acceleration", "linearAcceleration", "gyroscope", "magneticField"];
export type SensorKind = (typeof sensorKinds)[number];
export type VectorSensorKind = Exclude<SensorKind, 'rotation'>;
export type SensorUnit = 'rad' | 'm/s²' | 'rad/s' | 'µT';
export declare const sensorUnits: Readonly<Record<SensorKind, SensorUnit>>;
//# sourceMappingURL=sensor-kinds.d.ts.map