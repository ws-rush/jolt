import { parsePath } from './svg-path.js';
import { compilePath } from './core/path-track.js';
import { reducedMotion, timeScale } from './config.js';
import { fitTransition, mergeTransitions, resolveTransition, } from './transition.js';
export function preparePath(keyframes, base, overrides) {
    if (keyframes.orient !== undefined && typeof keyframes.orient !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Path orient must be a boolean.' : joltErrorCode("JHZZ9F8"));
    if (keyframes.path === undefined) {
        if (keyframes.orient !== undefined)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'orient requires a path.' : joltErrorCode("J4229N8"));
        return undefined;
    }
    if (keyframes.x !== undefined || keyframes.y !== undefined)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A path owns x and y; omit explicit x/y keyframes.' : joltErrorCode("JR1ZHZ9"));
    if (keyframes.orient && keyframes.rotate !== undefined)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'An oriented path owns rotate; omit explicit rotate keyframes.' : joltErrorCode("J0N8I69"));
    if (overrides.x || overrides.y || (keyframes.orient && overrides.rotate))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Use the path transition to time its coordinates together.' : joltErrorCode("JOUMDP6"));
    const geometry = parsePath(keyframes.path);
    const orient = keyframes.orient === true;
    const transition = resolveTransition(fitTransition(overrides.path ? mergeTransitions(base, overrides.path) : base, 2), 'opacity', 2);
    if (!Number.isFinite(transition.curve.type === 'tween' ? transition.curve.duration : 0) ||
        !Number.isFinite(transition.delay))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Path duration and delay must be finite.' : joltErrorCode("JW1QAPP"));
    const properties = orient ? ['x', 'y', 'rotate'] : ['x', 'y'];
    const first = geometry.at(0);
    let project;
    return {
        properties,
        starts: new Map(properties.map((property) => [property, first[property]])),
        transition,
        track(property, offset, requested) {
            project ??= compilePath(geometry, transition, {
                timeScale: timeScale(),
                reducedMotion: false,
            });
            const track = project(property, offset, requested);
            if (reducedMotion())
                return {
                    ...track,
                    delay: 0,
                    duration: 0,
                    repeat: 0,
                    reverse: false,
                    times: [0, 1],
                    values: [track.to, track.to],
                    end: 0,
                    arrival: 0,
                    valueAt: () => track.to,
                    velocityAt: () => 0,
                };
            return track;
        },
    };
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=path.js.map