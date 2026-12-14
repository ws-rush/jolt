import { DEFAULT_FRICTION, solveDecay } from '../core/decay.js';
import { precision } from '../core/properties.js';
export function decayPlans(velocity, options = {}) {
    if (!velocity ||
        typeof velocity !== 'object' ||
        Array.isArray(velocity) ||
        !options ||
        typeof options !== 'object' ||
        Array.isArray(options))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Decay requires translation velocities and options.' : joltErrorCode("JBUHOWA"));
    if (Object.keys(options).some((k) => k !== 'friction' && k !== 'snap'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown decay option.' : joltErrorCode("JOYRVP6"));
    const friction = options.friction ?? DEFAULT_FRICTION;
    if (!Number.isFinite(friction) || friction <= 0 || friction >= 1)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Decay friction must be between 0 and 1 exclusively.' : joltErrorCode("JAT5PFS"));
    const stops = (values) => {
        if (values === undefined)
            return undefined;
        if (!Array.isArray(values) || !values.length || ![...values].every(Number.isFinite))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Decay snap requires nonempty finite positions.' : joltErrorCode("JHRS1X4"));
        return [...values];
    };
    const snap = options.snap;
    if (snap !== undefined &&
        !Array.isArray(snap) &&
        (!snap ||
            typeof snap !== 'object' ||
            Object.keys(snap).some((k) => k !== 'x' && k !== 'y')))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Decay snap needs an array or x/y stops.' : joltErrorCode("JN628H2"));
    const shared = Array.isArray(snap) ? stops(snap) : undefined;
    const perAxis = snap;
    const x = shared ?? stops(perAxis?.x), y = shared ?? stops(perAxis?.y);
    return Object.entries(velocity).flatMap(([property, value]) => {
        if (property !== 'x' && property !== 'y')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Decay supports x/y translations.' : joltErrorCode("J2EAPPL"));
        if (value === undefined)
            return [];
        if (!Number.isFinite(value))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Decay velocity must be finite.' : joltErrorCode("JN97WRL"));
        solveDecay(0, value, friction, precision[property]);
        return [
            {
                property,
                source: property,
                frames: [null, null],
                relative: false,
                transition: {
                    curve: {
                        type: 'decay',
                        friction,
                        velocity: value,
                        snap: property === 'x' ? x : y,
                    },
                    delay: 0,
                    repeat: 0,
                    reverse: false,
                },
            },
        ];
    });
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=decay.js.map