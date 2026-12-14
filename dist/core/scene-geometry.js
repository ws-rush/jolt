/** Shortest longitude/heading interpolation. Coordinates use a local linear path, not a geodesic. */
export function shortestAngle(from, to, fraction) {
    const delta = ((((to - from + 180) % 360) + 360) % 360) - 180;
    return from + delta * fraction;
}
export function validateCoordinate(value) {
    if (!Number.isFinite(value.latitude) ||
        Math.abs(value.latitude) > 90 ||
        !Number.isFinite(value.longitude))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Coordinates need latitude in -90..90 and a finite longitude.' : joltErrorCode("J7RZKYY"));
}
export function coordinate(from, to, t) {
    return {
        latitude: Math.max(-90, Math.min(90, from.latitude + (to.latitude - from.latitude) * t)),
        longitude: shortestAngle(from.longitude, to.longitude, t),
    };
}
/** Unit quaternion slerp; q and -q describe the same orientation. */
export function interpolatePose(a, b, t) {
    const normalize = (q) => {
        const length = Math.hypot(...q);
        if (!Number.isFinite(length) || length < 1e-12)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Orientation must be a nonzero finite quaternion.' : joltErrorCode("J2DUZA2"));
        return q.map((v) => v / length);
    };
    const from = normalize(a.orientation), to = normalize(b.orientation);
    let dot = from.reduce((sum, v, i) => sum + v * to[i], 0);
    if (dot < 0) {
        dot = -dot;
        for (let i = 0; i < 4; i++)
            to[i] = -to[i];
    }
    const theta = Math.acos(Math.min(1, dot)), sine = Math.sin(theta);
    const x = sine < 1e-6 ? 1 - t : Math.sin((1 - t) * theta) / sine, y = sine < 1e-6 ? t : Math.sin(t * theta) / sine;
    return {
        position: a.position.map((v, i) => v + (b.position[i] - v) * t),
        orientation: normalize(from.map((v, i) => v * x + to[i] * y)),
    };
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=scene-geometry.js.map