const arrivals = new WeakMap();
const arrivalTimings = new WeakMap();
export function arrivalTimingOf(animation) {
    return arrivalTimings.get(animation);
}
export function setArrivalTiming(animation, timing) {
    arrivalTimings.set(animation, timing);
}
/**
 * Resolves once the animation looks done, which for a spring is well before
 * `finished`. Sequences move on to the next step then.
 */
export function arrivalOf(animation) {
    return arrivals.get(animation) ?? animation.finished;
}
export function setArrival(animation, arrival) {
    arrivals.set(animation, arrival);
}
//# sourceMappingURL=arrival.js.map