/** Progress a compiled `linear()` easing may drift from the runtime's between kept stops. */
export const LINEAR_TOLERANCE = 0.0005;
function keep(times, values, a, b, tolerance, kept) {
    let index = 0, worst = tolerance;
    for (let i = a + 1; i < b; i++) {
        const along = (times[i] - times[a]) / (times[b] - times[a]);
        const error = Math.abs(values[a] + (values[b] - values[a]) * along - values[i]);
        if (error > worst) {
            worst = error;
            index = i;
        }
    }
    if (!index)
        return;
    keep(times, values, a, index, tolerance, kept);
    kept.push(index);
    keep(times, values, index, b, tolerance, kept);
}
/**
 * The same CSS `linear()` easing with only the stops needed to stay within `tolerance`
 * of every original stop. Other easings are returned unchanged.
 */
export function simplifyLinear(easing, tolerance = LINEAR_TOLERANCE) {
    const body = /^linear\((.*)\)$/.exec(easing.trim())?.[1];
    if (!body)
        return easing;
    const stops = body.split(',').map((stop) => stop.trim().split(/\s+/));
    if (stops.length < 3 ||
        stops.some((stop) => stop.length !== 2 || !stop[1].endsWith('%')))
        return easing;
    const values = stops.map((stop) => Number(stop[0])), times = stops.map((stop) => parseFloat(stop[1]));
    if (values.some(Number.isNaN) || times.some((time, i) => i && time <= times[i - 1]))
        return easing;
    const kept = [0];
    keep(times, values, 0, stops.length - 1, tolerance, kept);
    kept.push(stops.length - 1);
    return `linear(${kept.map((i) => stops[i].join(' ')).join(',')})`;
}
//# sourceMappingURL=linear.js.map