const MAX_ENTRIES = 5_000;
const MAX_TIME = 300_000;
const MAX_BYTES = 2_000_000;
function object(value, fields) {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a trace object.' : joltErrorCode("JZFEQMK"));
    const result = value;
    if (Object.keys(result).length !== fields.length ||
        Object.keys(result).some((key) => !fields.includes(key)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown or missing trace fields. Text and image payloads are not accepted.' : joltErrorCode("JYVZALM"));
    return result;
}
function number(value, min = -1e9, max = 1e9) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Trace numbers must be finite and within their limits.' : joltErrorCode("J9DOUNX"));
    return value;
}
function integer(value, min = 0, max = 0xffffffff) {
    const n = number(value, min, max);
    if (!Number.isInteger(n))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a trace integer.' : joltErrorCode("JKDWK8X"));
    return n;
}
function choice(value, values) {
    if (!values.includes(value))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown trace enum value.' : joltErrorCode("JTU5G6E"));
    return value;
}
function id(value) {
    if (typeof value !== 'string' || !/^[a-zA-Z][a-zA-Z0-9_.-]{0,63}$/.test(value))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Use a stable, non-personal ASCII view ID (1–64 characters).' : joltErrorCode("JAAAOIM"));
    return value;
}
function label(value) {
    if (typeof value !== 'string' || !/^[a-zA-Z0-9 ._(),+-]{1,80}$/.test(value))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid OS/model metadata.' : joltErrorCode("JX60W8D"));
    return value;
}
function list(value, max) {
    if (!Array.isArray(value) || value.length > max)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid or oversized trace array.' : joltErrorCode("JFA3SI2"));
    return value;
}
function state(value) {
    const v = object(value, ['position', 'velocity', 'settled']);
    if (typeof v.settled !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a settled boolean.' : joltErrorCode("J2ISKCN"));
    return {
        position: number(v.position),
        velocity: number(v.velocity),
        settled: v.settled,
    };
}
function tolerance(value) {
    const v = object(value, ['position', 'velocity']);
    return { position: number(v.position, 0, 100), velocity: number(v.velocity, 0, 1000) };
}
function input(value, ids) {
    if (!value || typeof value !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid trace input.' : joltErrorCode("J0XCU05"));
    const type = value.type;
    const fields = {
        target: ['type', 'id', 'value'],
        gesture: ['type', 'id', 'phase', 'x', 'y', 'velocityX', 'velocityY', 'pointers'],
        layout: ['type', 'id', 'x', 'y', 'width', 'height'],
        scroll: ['type', 'id', 'offset'],
        keyboard: ['type', 'inset'],
        lifecycle: ['type', 'state'],
    };
    if (typeof type !== 'string' || !Object.hasOwn(fields, type))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown trace input type.' : joltErrorCode("JNJCMVI"));
    const v = object(value, fields[type]);
    const target = type === 'keyboard' || type === 'lifecycle' ? '' : id(v.id);
    if (target && !ids.has(target))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Trace input references an unknown view ID.' : joltErrorCode("J2X5C67"));
    switch (type) {
        case 'target':
            return { type, id: target, value: number(v.value) };
        case 'gesture': {
            const pointers = list(v.pointers, 10).map((p) => integer(p, 0, 255));
            if (new Set(pointers).size !== pointers.length)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Repeated pointer ID.' : joltErrorCode("JF9HJ63"));
            return {
                type,
                id: target,
                phase: choice(v.phase, ['begin', 'move', 'end', 'cancel']),
                x: number(v.x),
                y: number(v.y),
                velocityX: number(v.velocityX),
                velocityY: number(v.velocityY),
                pointers,
            };
        }
        case 'layout':
            return {
                type,
                id: target,
                x: number(v.x),
                y: number(v.y),
                width: number(v.width, 0, 100_000),
                height: number(v.height, 0, 100_000),
            };
        case 'scroll':
            return { type, id: target, offset: number(v.offset) };
        case 'keyboard':
            return { type, inset: number(v.inset, 0, 100_000) };
        default:
            return {
                type: 'lifecycle',
                state: choice(v.state, ['suspend', 'resume', 'unload', 'load']),
            };
    }
}
/** Strictly validates and copies a v1 trace. Unknown fields fail instead of leaking content. */
export function parseTrace(value) {
    if (typeof value === 'string') {
        if (value.length > MAX_BYTES)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Trace exceeds 2 MB.' : joltErrorCode("J3BVBIA"));
        value = JSON.parse(value);
    }
    const v = object(value, [
        'version',
        'seed',
        'settings',
        'metadata',
        'motions',
        'entries',
    ]);
    if (v.version !== 1)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unsupported interaction trace version.' : joltErrorCode("JKSHMGP"));
    const settings = object(v.settings, ['timeScale', 'reducedMotion']);
    if (typeof settings.reducedMotion !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid Reduced Motion setting.' : joltErrorCode("JBEQ2YU"));
    const m = object(v.metadata, [
        'platform',
        'os',
        'model',
        'refreshRate',
        'density',
        'width',
        'height',
    ]);
    const metadata = {
        platform: choice(m.platform, ['ios', 'android', 'web', 'test']),
        os: label(m.os),
        model: label(m.model),
        refreshRate: number(m.refreshRate, 1, 1000),
        density: number(m.density, 0.1, 20),
        width: number(m.width, 1, 100_000),
        height: number(m.height, 1, 100_000),
    };
    const motions = list(v.motions, 32).map((raw) => {
        const p = object(raw, [
            'id',
            'kind',
            'axis',
            'initial',
            'stiffness',
            'damping',
            'mass',
            'min',
            'max',
            'snap',
        ]);
        const min = number(p.min), max = number(p.max, min);
        return {
            id: id(p.id),
            kind: choice(p.kind, ['spring', 'drag']),
            axis: choice(p.axis, ['x', 'y']),
            initial: number(p.initial, min, max),
            stiffness: number(p.stiffness, 0.001, 100_000),
            damping: number(p.damping, 0, 10_000),
            mass: number(p.mass, 0.001, 1000),
            min,
            max,
            snap: list(p.snap, 64).map((s) => number(s, min, max)),
        };
    });
    const ids = new Set(motions.map((motion) => motion.id));
    if (!motions.length || ids.size !== motions.length)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Trace needs unique view identities.' : joltErrorCode("JTCGW3J"));
    let previous = 0;
    const entries = list(v.entries, MAX_ENTRIES).map((raw) => {
        const sample = raw && typeof raw === 'object' && Object.hasOwn(raw, 'expected');
        const e = object(raw, sample ? ['at', 'id', 'expected', 'tolerance'] : ['at', 'input']);
        const at = number(e.at, previous, MAX_TIME);
        previous = at;
        if (!sample)
            return { at, input: input(e.input, ids) };
        const target = id(e.id);
        if (!ids.has(target))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Checkpoint references an unknown view ID.' : joltErrorCode("JB68C7W"));
        return {
            at,
            id: target,
            expected: state(e.expected),
            tolerance: tolerance(e.tolerance),
        };
    });
    return {
        version: 1,
        seed: integer(v.seed),
        settings: {
            timeScale: number(settings.timeScale, 0.001, 100),
            reducedMotion: settings.reducedMotion,
        },
        metadata,
        motions,
        entries,
    };
}
/** Caller supplies a monotonic clock and explicitly chooses which semantic inputs to record. */
export function recordInteraction(options) {
    const trace = parseTrace({
        version: 1,
        seed: options.seed,
        settings: options.settings,
        metadata: options.metadata,
        motions: options.motions,
        entries: [],
    });
    const start = number(options.now(), -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
    let stopped = false;
    const append = (entry) => {
        if (stopped)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Trace recording has stopped.' : joltErrorCode("JWXEFEQ"));
        // Validate before retaining anything; never retain arbitrary input objects.
        const candidate = {
            ...trace,
            entries: [
                {
                    ...entry,
                    at: number(options.now() - start, trace.entries.at(-1)?.at ?? 0, MAX_TIME),
                },
            ],
        };
        if (trace.entries.length === MAX_ENTRIES)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Trace entry limit reached.' : joltErrorCode("JT3O543"));
        trace.entries.push(parseTrace(candidate).entries[0]);
    };
    return {
        input: (event) => append({ input: event }),
        checkpoint: (id, expected, tolerance = { position: 3, velocity: 30 }) => append({ id, expected, tolerance }),
        get size() {
            return trace.entries.length;
        },
        stop() {
            stopped = true;
            return parseTrace(trace);
        },
    };
}
/** A local PRNG: replay never changes Math.random or the application's global seed. */
export function traceRandom(seed) {
    let value = integer(seed);
    return () => {
        value = (value + 0x6d2b79f5) >>> 0;
        let n = Math.imul(value ^ (value >>> 15), value | 1);
        n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
        return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=interaction-trace.js.map