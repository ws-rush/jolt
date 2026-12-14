import { compilePath } from '../../core/path-track.js';
import { createTrack } from '../../core/track.js';
import { springs as springDefinitions } from '../../core/transition.js';
import { flatten } from '../curve.js';
import { prepare } from '../plan.js';
import { coreProperty } from '../properties.js';
import { Surface, Owner, clone, } from '../runtime.js';
import { sceneSteps } from '../scene.js';
import { resolveProperty } from '../style.js';
import { keyOf } from '../types.js';
import { NumericValue, MotionInputNode } from '../value.js';
import { claimValue, sampleValues, scheduleValues } from './values.js';
export function seekableTimeline(runtime, steps, options = {}) {
    runtime.assert();
    const leaves = sceneSteps(steps, options);
    const prepared = [];
    const surfaces = new Map();
    const claimed = new Map();
    for (const leaf of leaves) {
        const source = 'value' in leaf ? runtime.nodes.get(leaf.value) : undefined;
        let surface;
        if ('value' in leaf) {
            if (!source || source.disposed || !(source instanceof MotionInputNode))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scene values must be mutable numeric inputs owned by this runtime.' : joltErrorCode("JX1A3K7"));
        }
        else {
            runtime.targets(leaf.target);
            surface =
                surfaces.get(leaf.target) ??
                    runtime.surfaces.get(leaf.target) ??
                    new Surface(runtime, leaf.target);
            surface.assert();
            surfaces.set(leaf.target, surface);
        }
        const transition = typeof leaf.transition === 'string'
            ? { ...springDefinitions[leaf.transition], layer: leaf.layer }
            : { ...(leaf.transition ?? { duration: 300 }), layer: leaf.layer };
        if (typeof leaf.transition === 'string' &&
            !Object.hasOwn(springDefinitions, leaf.transition))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown scene spring.' : joltErrorCode("J8S6A9G"));
        const frames = 'value' in leaf ? { opacity: leaf.keyframes } : leaf.keyframes;
        const plans = prepare(frames, transition, runtime.presets, 1)[0];
        const target = surface?.target ?? source;
        let keys = claimed.get(target);
        if (!keys)
            claimed.set(target, (keys = new Set()));
        const paths = new Map();
        for (const plan of plans) {
            const key = keyOf(plan.property, plan.layer);
            if (keys.has(key))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Each scene channel has one descriptor; combine its movements into keyframes.' : joltErrorCode("JFTHY57"));
            keys.add(key);
            plan.transition = { ...plan.transition, delay: plan.transition.delay + leaf.at };
            const values = plan.frames.map((v) => {
                if (v === null)
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scene keyframes must be explicit.' : joltErrorCode("JBOA0OI"));
                if (surface)
                    return resolveProperty(surface.target, plan.property, plan.source, v);
                if (typeof v !== 'number' || !Number.isFinite(v))
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scene value tracks require finite numbers.' : joltErrorCode("J5AC78G"));
                return v;
            });
            if (plan.path && !paths.has(plan.path))
                paths.set(plan.path, compilePath(plan.path, plan.transition, {
                    timeScale: runtime.settings.timeScale,
                    reducedMotion: runtime.reduced(),
                }));
            const track = plan.path
                ? paths.get(plan.path)(plan.property, 0, plan.transition.delay)
                : createTrack(coreProperty(plan.property), values, plan.transition, 0, {
                    timeScale: runtime.settings.timeScale,
                    reducedMotion: runtime.reduced(),
                });
            prepared.push({
                surface,
                source,
                plan,
                track,
                points: flatten(track, runtime.maxKeyframes),
            });
        }
    }
    const at = runtime.now(), owner = new Owner(runtime, Math.max(0, ...prepared.map((p) => p.track.end)), at);
    const proposals = new Map(), valueEntries = [];
    for (const item of prepared) {
        const { surface, source, plan, track, points } = item;
        const entry = {
            property: plan.property,
            layer: plan.layer,
            track,
            points,
            owner,
        };
        if (surface) {
            const state = proposals.get(surface) ?? clone(surface.state);
            runtime.ensureRadius(state, surface, plan.property);
            const key = keyOf(plan.property, plan.layer);
            state.rest.delete(key);
            state.bindings.delete(key);
            state.entries.set(key, entry);
            proposals.set(surface, state);
        }
        else {
            const value = {
                ...entry,
                source: source,
            };
            valueEntries.push(value);
            owner.entries.add(value);
        }
    }
    runtime.transaction(proposals, at, new Map([
        [
            owner,
            {
                time: 0,
                paused: options.paused ?? false,
                pending: runtime.document.timeline.currentTime === null,
            },
        ],
    ]));
    for (const entry of valueEntries) {
        claimValue(runtime, entry);
    }
    sampleValues(runtime);
    scheduleValues(runtime);
    owner.refresh(at);
    return owner;
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=seekable-timeline.js.map