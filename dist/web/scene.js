export function sceneSteps(steps, options) {
    if (!options ||
        typeof options !== 'object' ||
        Object.keys(options).some((k) => k !== 'paused') ||
        (options.paused !== undefined && typeof options.paused !== 'boolean'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid seekable scene options.' : joltErrorCode("JZ75GUG"));
    const result = [];
    const visit = (entries, start, depth) => {
        if (!Array.isArray(entries) || depth > 16)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scene descriptors need arrays nested at most 16 levels.' : joltErrorCode("J1FT1KY"));
        for (const entry of entries) {
            if (!entry || typeof entry !== 'object' || Array.isArray(entry))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scenes require declarative tracks, not callbacks or handles.' : joltErrorCode("J5JB4D6"));
            const at = entry.at ?? 0;
            if (typeof at !== 'number' || !Number.isFinite(at) || at < 0)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Scene offsets must be nonnegative milliseconds.' : joltErrorCode("J0GRX4L"));
            if ('steps' in entry) {
                if (Object.keys(entry).some((k) => !['at', 'steps'].includes(k)))
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid nested scene descriptor.' : joltErrorCode("J28WDHE"));
                visit(entry.steps, start + at, depth + 1);
            }
            else {
                if (Object.keys(entry).some((k) => !['at', 'target', 'value', 'keyframes', 'transition', 'layer'].includes(k)) ||
                    'target' in entry === 'value' in entry)
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A scene track needs one target or numeric motion value.' : joltErrorCode("JMRLTX0"));
                const hasPath = 'target' in entry && entry.keyframes?.path !== undefined;
                const frames = 'value' in entry
                    ? [entry.keyframes]
                    : Object.entries(entry.keyframes ?? {})
                        .filter(([key]) => key !== 'path' && key !== 'orient')
                        .map(([, value]) => value);
                if ((!frames.length && !hasPath) ||
                    frames.some((v) => !Array.isArray(v) ||
                        v.length < 2 ||
                        v.some((x) => x === null || x === undefined)))
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scene tracks need explicit endpoint arrays.' : joltErrorCode("JW0M89M"));
                if ('value' in entry && entry.layer !== undefined)
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Numeric scene values do not have view layers.' : joltErrorCode("JCT9H29"));
                result.push({ ...entry, at: start + at });
            }
        }
    };
    visit(steps, 0, 0);
    return result;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=scene.js.map