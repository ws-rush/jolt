/** Invalid arithmetic settles to zero, never NaN/Infinity in a native property. */
export function scalarSample(op, a, av, b = 0, bv = 0, c = 0) {
    let value, velocity;
    switch (op) {
        case 'add':
            value = a + b;
            velocity = av + bv;
            break;
        case 'sub':
            value = a - b;
            velocity = av - bv;
            break;
        case 'mul':
            value = a * b;
            velocity = av * b + a * bv;
            break;
        case 'div':
            value = b === 0 ? 0 : a / b;
            velocity = b === 0 ? 0 : (av * b - a * bv) / (b * b);
            break;
        case 'min':
            value = Math.min(a, b);
            velocity = a < b ? av : a > b ? bv : 0;
            break;
        case 'max':
            value = Math.max(a, b);
            velocity = a > b ? av : a < b ? bv : 0;
            break;
        case 'clamp':
            value = Math.min(c, Math.max(b, a));
            velocity = a <= b || a >= c ? 0 : av;
            break;
        case 'abs':
            value = Math.abs(a);
            velocity = Math.sign(a) * av;
            break;
        case 'sin':
            value = Math.sin(a);
            velocity = Math.cos(a) * av;
            break;
        case 'cos':
            value = Math.cos(a);
            velocity = -Math.sin(a) * av;
            break;
        // This is a first-derivative source, not an acceleration estimator.
        case 'velocity':
            value = av;
            velocity = 0;
            break;
    }
    return {
        value: Number.isFinite(value) ? value : 0,
        velocity: Number.isFinite(value) && Number.isFinite(velocity) ? velocity : 0,
    };
}
export function scalarBounds(minimum, maximum) {
    if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum > maximum)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Scalar bounds must be finite and ordered.' : joltErrorCode("JFHA143"));
}
/** Adapters validate identity/lifecycle; this factory keeps the public vocabulary shared. */
export function scalarOperations(make) {
    const binary = (op, value) => {
        if (value === undefined)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A scalar operation needs an operand.' : joltErrorCode("J9Y3JLO"));
        return make(op, value);
    };
    return {
        add: (value) => binary('add', value),
        sub: (value) => binary('sub', value),
        mul: (value) => binary('mul', value),
        div: (value) => binary('div', value),
        min: (value) => binary('min', value),
        max: (value) => binary('max', value),
        clamp: (minimum, maximum) => {
            scalarBounds(minimum, maximum);
            return make('clamp', minimum, maximum);
        },
        abs: () => make('abs'),
        sin: () => make('sin'),
        cos: () => make('cos'),
        velocity: () => make('velocity'),
    };
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=scalar.js.map