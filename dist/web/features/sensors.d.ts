import type { WebRuntime } from '../runtime.js';
import { type WebSensorOptions, type WebSensorKind } from '../sensors.js';
export declare function sensor(runtime: WebRuntime, kind: 'rotation', options?: WebSensorOptions): import('../sensors.js').WebRotationSensor;
export declare function sensor<K extends import('../../core/sensor-kinds.js').VectorSensorKind>(runtime: WebRuntime, kind: K, options?: WebSensorOptions): import('../sensors.js').WebVectorSensor<K>;
export declare function sensor(runtime: WebRuntime, kind: WebSensorKind, options?: WebSensorOptions): import('../sensors.js').WebRotationSensor | import('../sensors.js').WebVectorSensor;
//# sourceMappingURL=sensors.d.ts.map