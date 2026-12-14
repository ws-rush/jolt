import { type Coordinate, type MapKitCamera, type MapLibreCamera, type ScenePose } from './core/scene-geometry.js';
export { shortestAngle, interpolatePose } from './core/scene-geometry.js';
export type { Coordinate, MapKitCamera, MapLibreCamera, ScenePose, } from './core/scene-geometry.js';
export declare const mapKitCoordinate: (target: object) => import("./native-property.js").NativeProperty<Coordinate>;
export declare const mapKitCamera: (target: object) => import("./native-property.js").NativeProperty<MapKitCamera>;
export declare const mapLibreCoordinate: (target: object) => import("./native-property.js").NativeProperty<Coordinate>;
export declare const mapLibreCamera: (target: object) => import("./native-property.js").NativeProperty<MapLibreCamera>;
export declare const sceneKitPose: (target: object) => import("./native-property.js").NativeProperty<ScenePose>;
//# sourceMappingURL=native-properties.d.ts.map