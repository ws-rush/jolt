export interface Coordinate {
    latitude: number;
    longitude: number;
}
export interface MapKitCamera extends Coordinate {
    altitude: number;
    pitch: number;
    heading: number;
}
export interface MapLibreCamera extends Coordinate {
    zoom: number;
    tilt: number;
    bearing: number;
}
export interface ScenePose {
    position: readonly [number, number, number];
    orientation: readonly [number, number, number, number];
}
/** Shortest longitude/heading interpolation. Coordinates use a local linear path, not a geodesic. */
export declare function shortestAngle(from: number, to: number, fraction: number): number;
export declare function validateCoordinate(value: Coordinate): void;
export declare function coordinate(from: Coordinate, to: Coordinate, t: number): Coordinate;
/** Unit quaternion slerp; q and -q describe the same orientation. */
export declare function interpolatePose(a: ScenePose, b: ScenePose, t: number): ScenePose;
//# sourceMappingURL=scene-geometry.d.ts.map