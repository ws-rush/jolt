import { Application } from '@nativescript/core';
import { toView } from './animate.js';
import { timeScale } from './config.js';
import { ViewAnimation } from './engine.js';
import { asRoot, detachBindings, isMotionValue, } from './motion-value.js';
import { defaults } from './core/properties.js';
import { TimedAnimation } from './timed-animation.js';
import { createTrack } from './track.js';
import { resolveTransition, springs, } from './transition.js';
/**
 * A finite, precompiled scene. All participants share one control; no child
 * handles or callback effects are accepted. Loaded views and explicit numeric
 * keyframes keep validation and timing independent of future application code.
 */
export function seekableTimeline(steps, options = {}) {
    const prepared = [];
    const claimed = new Map();
    const keys = (value, allowed) => {
        if (Object.keys(value).some((key) => !allowed.includes(key)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A seekable scene accepts only declarative numeric tracks and nested steps.' : joltErrorCode("JF6VSTP"));
    };
    keys(options, ['paused']);
    if (options.paused !== undefined && typeof options.paused !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'paused must be a boolean.' : joltErrorCode("JPUTMWO"));
    const visit = (entries, offset, depth) => {
        if (!Array.isArray(entries) || depth > 16)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Seekable steps must be an array, nested at most 16 levels.' : joltErrorCode("JV8FNLR"));
        for (const entry of entries) {
            if (!entry || typeof entry !== 'object' || Array.isArray(entry))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Seekable scenes do not accept callbacks or animation handles.' : joltErrorCode("J5269V8"));
            const at = entry.at ?? 0;
            if (!Number.isFinite(at) || at < 0)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Scene positions must be finite, nonnegative milliseconds.' : joltErrorCode("JRL8TGS"));
            const start = offset + at;
            if ('steps' in entry) {
                keys(entry, ['steps', 'at']);
                visit(entry.steps, start, depth + 1);
                continue;
            }
            keys(entry, ['target', 'value', 'keyframes', 'at', 'transition', 'layer']);
            if ('target' in entry === 'value' in entry)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A seekable track needs either a view target or a motion value.' : joltErrorCode("J7FO7IZ"));
            const layer = entry.layer;
            if (layer !== undefined && (typeof layer !== 'string' || !layer))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A layer needs a nonempty name.' : joltErrorCode("JC7D3H2"));
            if ('value' in entry && (layer !== undefined || !isMotionValue(entry.value)))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Value tracks require a numeric motionValue() base channel.' : joltErrorCode("JK1J71X"));
            const view = 'target' in entry ? toView(entry.target) : undefined;
            if (view && (!view.isLoaded || !view.nativeViewProtected))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Seekable scene views must already be loaded.' : joltErrorCode("JMX2L0O"));
            const value = 'value' in entry ? entry.value : undefined;
            const owner = view ?? value;
            let owned = claimed.get(owner);
            if (!owned)
                claimed.set(owner, (owned = new Set()));
            const transition = typeof entry.transition === 'string'
                ? springs[entry.transition]
                : (entry.transition ?? { duration: 300 });
            if (!transition || typeof transition !== 'object')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid seekable transition.' : joltErrorCode("JWYZUZR"));
            keys(transition, [
                'type',
                'duration',
                'ease',
                'times',
                'easeTrack',
                'delay',
                'repeat',
                'repeatType',
                'repeatDelay',
                'stiffness',
                'damping',
                'mass',
                'bounce',
                'velocity',
                'acceleration',
                'restitution',
            ]);
            if (Array.isArray(transition.repeatDelay))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Seekable repeat delays must be deterministic numbers.' : joltErrorCode("J87GPZ0"));
            const easing = 'ease' in transition ? transition.ease : undefined;
            if (typeof easing === 'function' ||
                (Array.isArray(easing) && easing.some((x) => typeof x === 'function')))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Seekable scenes require named or cubic-bezier easings.' : joltErrorCode("J1XYHKF"));
            const repeat = transition.repeat ?? 0;
            if (!Number.isInteger(repeat) || repeat < 0 || repeat > 100)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Seekable tracks support zero to 100 repeats.' : joltErrorCode("JEMJLO2"));
            const frames = value
                ? [['opacity', entry.keyframes]]
                : Object.entries(entry.keyframes);
            if (!frames.length)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A seekable track needs keyframes.' : joltErrorCode("J9GTENZ"));
            for (const [name, raw] of frames) {
                if (name !== 'scale' && !Object.hasOwn(defaults, name))
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Seekable view tracks support transforms and opacity.' : joltErrorCode("J4BBA40"));
                if (!Array.isArray(raw) ||
                    raw.length < 2 ||
                    ![...raw].every((x) => typeof x === 'number' && Number.isFinite(x)))
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Seekable keyframes need at least two explicit finite numbers.' : joltErrorCode("JPMHPIJ"));
                for (const property of name === 'scale'
                    ? ['scaleX', 'scaleY']
                    : [name]) {
                    const key = `${property}#${layer ?? ''}`;
                    if (owned.has(key))
                        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Each scene channel has one track; combine its movements into keyframes.' : joltErrorCode("JIOISTJ"));
                    owned.add(key);
                    const resolved = resolveTransition(transition, property, raw.length);
                    resolved.delay += start;
                    const track = createTrack(property, raw, resolved, 0);
                    if (!Number.isFinite(track.end) || track.end > 600000 / timeScale())
                        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Seekable tracks must finish within ten unscaled minutes.' : joltErrorCode("JA32403"));
                    prepared.push({ view, value, layer, track });
                    if (prepared.length > 256)
                        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A seekable scene supports at most 256 channels.' : joltErrorCode("J4RKFPB"));
                }
            }
        }
    };
    visit(steps, 0, 0);
    const duration = Math.max(0, ...prepared.map(({ track }) => track.end));
    // Compile the full native representation before taking any ownership.
    const tracks = prepared.map((item) => ({
        ...item,
        track: padTrack(item.track, duration),
    }));
    const children = [];
    const views = [...new Set(tracks.flatMap(({ view }) => (view ? [view] : [])))];
    let interrupted = false;
    let automaticPause = false;
    let off = () => { };
    const scene = new TimedAnimation(duration, duration, (time, paused) => {
        for (const child of children) {
            if (paused)
                child.pause();
            child.progress = duration ? time / duration : 1;
            if (!paused)
                child.play();
        }
    }, (completed) => {
        for (const child of children) {
            if (completed) {
                child.progress = 1;
                child.play();
            }
            else
                child.stop();
            if (child instanceof ViewAnimation)
                child.releaseGroup();
        }
        off();
    });
    const unloaded = () => {
        if (!Application.suspended)
            scene.stop();
    };
    const pause = scene.pause.bind(scene);
    scene.pause = () => {
        // An explicit pause during suspension cancels the pending automatic resume.
        automaticPause = false;
        pause();
    };
    const suspend = () => {
        if (!scene.paused && !scene.done) {
            automaticPause = true;
            pause();
        }
    };
    const resume = () => {
        if (automaticPause) {
            automaticPause = false;
            scene.play();
        }
    };
    off = () => {
        views.forEach((view) => view.off('unloaded', unloaded));
        Application.off(Application.suspendEvent, suspend);
        Application.off(Application.resumeEvent, resume);
    };
    try {
        const plans = new Map();
        for (const { view, track, layer } of tracks)
            if (view) {
                const list = plans.get(view) ?? [];
                plans.set(view, list);
                list.push({
                    property: track.property,
                    keyframes: track.values,
                    transition: resolveTransition({ duration }, track.property, 2),
                    track: () => track,
                    layer,
                });
            }
        for (const [view, list] of plans) {
            detachBindings(view, list.filter((plan) => plan.layer === undefined).map((plan) => plan.property));
            children.push(new ViewAnimation(view, list, undefined, true));
        }
        for (const { value, track } of tracks)
            if (value)
                children.push(asRoot(value).playTrack(track));
        children.forEach((child) => {
            void child.finished.then((ok) => {
                if (!ok)
                    interrupted = true;
            });
        });
        views.forEach((view) => view.on('unloaded', unloaded));
        Application.on(Application.suspendEvent, suspend);
        Application.on(Application.resumeEvent, resume);
        if (options.paused)
            scene.pause();
        scene.progress = 0;
        scene.start();
    }
    catch (error) {
        scene.stop();
        throw error;
    }
    const finished = scene.finished.then(async (ok) => {
        const results = await Promise.all(children.map((child) => child.finished));
        return ok && !interrupted && results.every(Boolean);
    });
    // Keep the registered clock on the actual handle; only aggregate the outcome.
    Object.defineProperty(scene, 'finished', { value: finished });
    return scene;
}
/** Expand finite repeats and hold both ends for the shared scene interval. */
function padTrack(track, duration) {
    if (!duration)
        return track;
    const times = [0], values = [track.valueAt(0)];
    const add = (time, value) => {
        const offset = Math.fround(Math.max(0, Math.min(1, time / duration)));
        const last = times.length - 1;
        if (offset === times[last]) {
            if (value === values[last])
                return;
            if (offset === 0) {
                values[last] = value;
                return;
            }
            // A loop reset is a discontinuity. Give Android distinct float fractions
            // instead of a zero-length interval (FloatKeyframeSet divides by its span).
            const previous = times[last - 1] ?? 0;
            times[last] = Math.fround(offset - Math.min(1e-6, (offset - previous) / 2));
            if (times[last] <= previous) {
                values[last] = value;
                times[last] = offset;
                return;
            }
        }
        times.push(offset);
        values.push(value);
    };
    if (track.delay > 0)
        add(track.delay, values[0]);
    for (let iteration = 0; iteration <= track.repeat && track.duration > 0; iteration++) {
        const reversed = track.reverse && iteration % 2 === 1;
        for (let k = 0; k < track.times.length; k++) {
            const i = reversed ? track.times.length - 1 - k : k;
            add(track.delay +
                (iteration + (reversed ? 1 - track.times[i] : track.times[i])) *
                    track.duration, track.values[i]);
            if (times.length > 100000)
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Seekable scene sample budget exceeded.' : joltErrorCode("JLDOHJJ"));
        }
    }
    add(track.end, track.to);
    add(duration, track.to);
    return {
        ...track,
        delay: 0,
        duration,
        end: duration,
        arrival: duration,
        times,
        values,
        repeat: 0,
        reverse: false,
        valueAt: (time) => (time >= track.end ? track.to : track.valueAt(time)),
        velocityAt: (time) => (time >= track.end ? 0 : track.velocityAt(time)),
    };
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=seekable-timeline.js.map