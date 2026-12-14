import { resolveTransition } from './transition.js';
/** A fresh plain configuration, usable unchanged after an application restart. */
export function inspectorSpring(value) {
    const fields = 'duration' in value
        ? ['duration', 'bounce']
        : ['stiffness', 'damping', 'mass'];
    for (const key of fields) {
        const n = value[key];
        if (!Number.isFinite(n))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid spring ${key}.` : joltErrorCode("JX1Q0H3"));
    }
    const result = 'duration' in value
        ? { type: 'spring', duration: value.duration, bounce: value.bounce }
        : {
            type: 'spring',
            stiffness: value.stiffness,
            damping: value.damping,
            mass: value.mass,
        };
    if ('duration' in value) {
        if (value.duration <= 0 || value.bounce <= -1 || value.bounce >= 1)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Use a positive spring duration and bounce between -1 and 1.' : joltErrorCode("JB9RIGI"));
    }
    else if (value.stiffness <= 0 || value.damping < 0 || value.mass <= 0) {
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Spring stiffness/mass must be positive and damping nonnegative.' : joltErrorCode("JQ362B6"));
    }
    resolveTransition(result, 'x', 2);
    return result;
}
export function springCode(options) {
    const target = options.target ?? 'card';
    if (!/^[A-Za-z_$][\w$]*$/.test(target) || !Number.isFinite(options.to))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Use a target identifier and a finite translation.' : joltErrorCode("JGI1QVJ"));
    const spring = inspectorSpring(options.spring);
    return `import { animate } from '@rafaelaugusto/jolt'\n\nanimate(${target}, { x: [0, ${options.to}] }, ${JSON.stringify({ ...spring, velocity: 0 }, null, 2)})\n`;
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=inspector-spring.js.map