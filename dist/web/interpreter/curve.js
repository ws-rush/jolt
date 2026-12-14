import { bezierOf, cubicBezier, linear, resolveEasing } from '../../core/easing.js';
import { solveSpring, springPhysics } from '../../core/spring.js';
export const springs = {
    smooth: { type: 'spring', duration: 500, bounce: 0 },
    snappy: { type: 'spring', duration: 400, bounce: 0.15 },
    bouncy: { type: 'spring', duration: 550, bounce: 0.4 },
};
const STEP = 1000 / 60;
export const timingKeys = ['delay', 'repeat', 'repeatType', 'repeatDelay'];
export const length = (segment) => segment.duration && segment.duration * (segment.repeat + 1);
/** Time inside one play, with `alternate` plays running backwards. */
export function local(segment, time) {
    const { duration, repeat, alternate } = segment;
    if (time <= 0 || !duration)
        return time <= 0 ? 0 : duration;
    if (time >= length(segment))
        return alternate && repeat % 2 ? 0 : duration;
    const play = Math.floor(time / duration), within = time - play * duration;
    return alternate && play % 2 ? duration - within : within;
}
export function curveOf(ref, curves) {
    if (typeof ref !== 'string')
        return ref ?? {};
    const curve = curves[ref] ?? springs[ref];
    if (!curve)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown curve "${ref}".` : joltErrorCode("JPIIP9I"));
    return curve;
}
function css(ease) {
    if (ease === linear)
        return 'linear';
    const bezier = bezierOf(ease);
    return bezier ? `cubic-bezier(${bezier})` : progressCSS(ease, 1, 1 / 40);
}
/** A CSS `linear()` easing through `progress` sampled on [0, span]. */
export function progressCSS(progress, span, step) {
    const points = [];
    for (let time = 0;; time = Math.min(span, time + step)) {
        points.push(`${+progress(time).toFixed(4)} ${+((time / span) * 100).toFixed(3)}%`);
        if (time >= span)
            break;
    }
    return `linear(${points})`;
}
function easingOf(description) {
    if (typeof description === 'object' && 'samples' in description) {
        const samples = description.samples;
        return (p) => {
            const position = Math.min(1, Math.max(0, p)) * (samples.length - 1);
            const index = Math.min(samples.length - 2, Math.floor(position));
            return (samples[index] + (samples[index + 1] - samples[index]) * (position - index));
        };
    }
    return Array.isArray(description)
        ? cubicBezier(...description)
        : resolveEasing(description);
}
const physical = /^(x|y|scale[XY]?|rotate[XY]?)$/;
export const isSpring = (curve, property, frames) => curve.type
    ? curve.type === 'spring'
    : ['stiffness', 'damping', 'mass', 'bounce', 'velocity'].some((key) => curve[key] !== undefined) ||
        !(curve.duration !== undefined ||
            curve.ease !== undefined ||
            curve.times !== undefined ||
            frames > 2 ||
            !physical.test(property));
const precisionOf = (property) => /^[xy]$/.test(property)
    ? 0.25
    : /^rotate|Width|Radius/.test(property)
        ? 0.1
        : /^scale/.test(property)
            ? 0.001
            : 0.002;
/** `velocity` is in units per second along the property, from the interrupted motion. */
export function segment(property, curve, frames, start, velocity, slowdown = 1) {
    const first = frames[0], last = frames.at(-1);
    const repeat = curve.repeat === 'infinite' ? Infinity : (curve.repeat ?? 0);
    const timing = { start, repeat, alternate: curve.repeatType === 'reverse' };
    if (isSpring(curve, property, frames.length)) {
        const physics = springPhysics(curve);
        const numeric = typeof first === 'number' && typeof last === 'number';
        const motion = numeric
            ? solveSpring(physics, first, last, (velocity + (curve.velocity ?? 0)) * slowdown, precisionOf(property))
            : solveSpring(physics, 0, 1, 0, 0.001);
        const duration = motion.duration * slowdown;
        const position = (time) => motion.position(time / slowdown);
        const progress = numeric
            ? (time) => (first === last ? 1 : (position(time) - first) / (last - first))
            : position;
        const steps = Math.max(1, Math.ceil((duration / 1000) * 60));
        const distance = (i) => Math.abs(progress((i / steps) * duration) - 1);
        let i = steps, farthest = 0;
        for (let j = 0; j < steps; j++)
            farthest = Math.max(farthest, distance(j));
        while (i > 0 && distance(i - 1) <= farthest * 0.05)
            i--;
        const result = {
            ...timing,
            arrival: repeat ? duration && duration * (repeat + 1) : (i / steps) * duration,
            duration,
            frames: [first, last],
            offsets: [0, 1],
            easings: first === last ? [] : [progressCSS(progress, duration, STEP)],
            progress: (time) => progress(local(result, time)),
            spring: physics,
            ...(numeric && {
                at: (time) => position(local(result, time)),
                speed: (time) => motion.velocity(local(result, time) / slowdown) / slowdown,
            }),
        };
        return result;
    }
    const duration = (curve.duration ?? 300) * slowdown;
    const offsets = curve.times ?? frames.map((_, index) => index / Math.max(1, frames.length - 1));
    const list = Array.isArray(curve.ease) && typeof curve.ease[0] !== 'number';
    const eases = frames
        .slice(1)
        .map((_, index) => easingOf((list
        ? curve.ease[index]
        : curve.ease) ?? 'easeOut'));
    const position = (time) => {
        const p = duration ? local(result, time) / duration : 1;
        let index = 0;
        while (index < offsets.length - 2 && p > offsets[index + 1])
            index++;
        const span = offsets[index + 1] - offsets[index];
        return index + eases[index](span ? (p - offsets[index]) / span : 1);
    };
    const at = (time) => {
        const p = position(time), index = Math.min(frames.length - 2, Math.floor(p));
        const a = frames[index];
        return a + (frames[index + 1] - a) * (p - index);
    };
    const result = {
        ...timing,
        arrival: duration && duration * (repeat + 1),
        duration,
        frames,
        offsets,
        easings: eases.map(css),
        progress: (time) => position(time) / Math.max(1, frames.length - 1),
        ...(frames.every((frame) => typeof frame === 'number') && {
            at,
            speed: (time) => (at(time + 0.5) - at(time - 0.5)) * 1000,
        }),
    };
    return result;
}
const springy = (curve) => curve.type === 'spring' ||
    ['stiffness', 'damping', 'mass', 'bounce', 'velocity'].some((key) => curve[key] !== undefined);
/** The same merge as `animate()` options over a preset or a per-property override. */
export function merged(base, override) {
    if (!override)
        return base;
    if (Object.keys(override).every((key) => timingKeys.includes(key)) ||
        !(springy(base) || springy(override)))
        return { ...base, ...override };
    const timing = Object.fromEntries(Object.entries(base).filter(([key]) => timingKeys.includes(key)));
    return { ...timing, ...override };
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=curve.js.map