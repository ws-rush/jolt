import { presets } from './presets.js';
const names = new Set([
    'fadeIn',
    'fadeInUp',
    'fadeInDown',
    'fadeInLeft',
    'fadeInRight',
    'zoomIn',
    'popIn',
    'flipInX',
    'flipInY',
    'fadeOut',
    'fadeOutUp',
    'fadeOutDown',
    'fadeOutLeft',
    'fadeOutRight',
    'zoomOut',
]);
/** Pure recipe construction; registration and resource ownership stay in the runtime. */
export function createPreset(name, parameters = {}) {
    if (!names.has(name))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a portable finite preset name.' : joltErrorCode("JG8XL0G"));
    if (!parameters || typeof parameters !== 'object' || Array.isArray(parameters))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Preset parameters must be an object.' : joltErrorCode("J3N2B88"));
    for (const [key, value] of Object.entries(parameters)) {
        if (!['distance', 'scale', 'direction', 'duration'].includes(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown preset parameter "${key}".` : joltErrorCode("JBGXQW9"));
        if (value === undefined)
            continue;
        if (key === 'direction') {
            if (!['up', 'down', 'left', 'right'].includes(value))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid preset direction.' : joltErrorCode("J2EBILG"));
        }
        else if (typeof value !== 'number' ||
            !Number.isFinite(value) ||
            value < 0 ||
            value > (key === 'duration' ? 60_000 : key === 'scale' ? 100 : 1_000_000))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid preset ${key}.` : joltErrorCode("JL3Y4BX"));
    }
    const original = presets[name];
    const keyframes = Object.fromEntries(Object.entries(original.keyframes).map(([key, value]) => [
        key,
        Array.isArray(value) ? [...value] : value,
    ]));
    const transition = { ...original.transition };
    for (const channel of ['x', 'y', 'scale', 'rotateX', 'rotateY', 'opacity'])
        if (transition[channel])
            transition[channel] = { ...transition[channel] };
    const entering = !name.includes('Out');
    const direction = parameters.direction;
    if (direction) {
        delete keyframes.x;
        delete keyframes.y;
        const horizontal = direction === 'left' || direction === 'right';
        const sign = direction === 'left' || direction === 'up' ? -1 : 1;
        const amount = (parameters.distance ?? 24) * sign * (!horizontal && entering ? -1 : 1);
        keyframes[horizontal ? 'x' : 'y'] = entering ? [amount, 0] : amount;
    }
    else if (parameters.distance !== undefined) {
        for (const channel of ['x', 'y']) {
            const value = keyframes[channel];
            if (typeof value === 'number')
                keyframes[channel] = Math.sign(value) * parameters.distance;
            else if (value)
                keyframes[channel] = value.map((n) => Math.sign(n) * parameters.distance);
        }
    }
    if (parameters.scale !== undefined)
        keyframes.scale = entering ? [parameters.scale, 1] : parameters.scale;
    if (parameters.duration !== undefined)
        return {
            keyframes,
            transition: {
                type: 'tween',
                duration: parameters.duration,
                ease: entering ? 'easeOut' : 'easeIn',
            },
        };
    return { keyframes, transition };
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=preset-recipe.js.map