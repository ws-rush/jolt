import type { WebMotion } from '../context.js';
export declare function sensor(motion: WebMotion, kind: 'rotation', options?: import('../sensors.js').WebSensorOptions): import('../sensors.js').WebRotationSensor;
export declare function sensor<K extends import('../../core/sensor-kinds.js').VectorSensorKind>(motion: WebMotion, kind: K, options?: import('../sensors.js').WebSensorOptions): import('../sensors.js').WebVectorSensor<K>;
export declare function sensor(motion: WebMotion, kind: import('../sensors.js').WebSensorKind, options?: import('../sensors.js').WebSensorOptions): import('../sensors.js').WebRotationSensor | import('../sensors.js').WebVectorSensor;
//# sourceMappingURL=sensors.d.ts.map