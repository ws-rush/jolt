import { attach } from './context.js';
import { limitRigTrack } from '../core/rig-limit.js';
import { compilePath } from '../core/path-track.js';
import { animationHaptics } from './haptics.js';
import { resolveHaptic } from '../core/haptic.js';
import { ContextTimers } from './timers.js';
import { composePrepared } from '../core/sequence.js';
import { sequenceSteps } from './sequence-steps.js';
import { registerPlayback, playbackSource, } from '../core/playback.js';
import { setArrival, setArrivalTiming } from '../core/arrival.js';
import { createWebScope } from './scope.js';
import { createTrack } from '../core/track.js';
import { createOwnership } from '../core/ownership.js';
import { validateProgress } from '../core/playback.js';
import { presets as builtins } from '../core/presets.js';
import { compose, poseAt, formatPose } from './compose.js';
import { FrameScheduler } from './scheduler.js';
import { surfaceConflict } from './surface-conflict.js';
import { cyclesFor, endless, flatten, sampled, span } from './curve.js';
import { prepare } from './plan.js';
import { readProperty, resolveProperty } from './style.js';
import { coreProperty, expand, isColor, isRadius, isShadow, shadowProperties, isTransform, keyframeProperties, transformProperties, } from './properties.js';
import { identity, keyOf, multiplicative, properties, } from './types.js';
const LOOP_WINDOW = 30_000;
// WebKit's cost of starting an effect grows with the square of its keyframes.
const LOOP_KEYFRAMES = 256;
const clockTiming = (end) => Number.isFinite(end)
    ? { duration: end, iterations: 1 }
    : { duration: 1000, iterations: Infinity };
export const clone = (state) => ({
    bindings: new Map(state.bindings),
    entries: new Map(state.entries),
    rest: new Map(state.rest),
});
// Only a co-ownership guard is shared. Configuration, presets, clocks and tokens
// belong to each runtime; this weak registry cannot retain a document or target.
const owners = new WeakMap();
export class Surface {
    runtime;
    target;
    state;
    effect;
    disposed = false;
    rebuilds = 0;
    frameCount = 0;
    path = 'finite';
    original;
    written;
    paint = new Map();
    className;
    origin;
    geometrySize;
    baseline;
    geometryObserver;
    geometryLeases = new Set();
    get geometryObservers() {
        return this.geometryObserver ? 1 : 0;
    }
    task = {
        read: () => {
            try {
                this.assert();
            }
            catch (error) {
                this.runtime.release(this.target);
                throw error;
            }
        },
        update: () => !this.disposed &&
            [...this.state.entries.values()].some((e) => !e.owner.paused && !e.owner.pending),
        write: () => {
            if (!this.disposed && this.state.bindings.size && this.path !== 'scroll-timeline')
                this.render(this.runtime.now());
        },
    };
    rest(state = this.state) {
        return [
            ...state.rest.values(),
            ...[...state.bindings.values()].map((e) => ({
                property: e.property,
                value: e.source.get(),
            })),
        ];
    }
    render(at) {
        this.write(formatPose(poseAt(this.snapshot(this.state, at), this.rest()), this.baseline));
    }
    write(style) {
        this.target.style.transform = style.transform;
        this.target.style.opacity = style.opacity;
        this.written = {
            transform: this.target.style.transform,
            opacity: this.target.style.opacity,
        };
        for (const [name, value] of Object.entries(style.paint ?? {})) {
            let held = this.paint.get(name);
            if (!held) {
                held = {
                    original: this.target.style.getPropertyValue(name),
                    priority: this.target.style.getPropertyPriority(name),
                    written: '',
                };
                this.paint.set(name, held);
            }
            this.target.style.setProperty(name, value);
            held.written = this.target.style.getPropertyValue(name);
        }
    }
    constructor(runtime, target) {
        this.runtime = runtime;
        this.target = target;
        if (owners.has(target))
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The target is already owned by another Web runtime.' : joltErrorCode("JG9FALS"));
        const css = runtime.view.getComputedStyle(target);
        const baseline = new runtime.view.DOMMatrix(css.transform === 'none' ? undefined : css.transform);
        if (!baseline.is2D)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Web motion requires a static 2D CSS transform baseline.' : joltErrorCode("J3CTPNK"));
        if (['inline', 'none', 'contents'].includes(css.display))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'The motion surface must have a transformable box.' : joltErrorCode("JL3X8Y8"));
        if ([css.translate, css.rotate, css.scale].some((v) => v !== 'none'))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Individual CSS transforms must be none on a motion surface.' : joltErrorCode("JXGI49T"));
        if (target.getAnimations().length ||
            css.transitionDuration.split(',').some((v) => parseFloat(v) > 0))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Existing animations and transitions must be removed from the motion surface.' : joltErrorCode("JB6KHEQ"));
        if (['transform', 'opacity'].some((p) => target.style.getPropertyPriority(p)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Important inline motion styles are unsupported.' : joltErrorCode("J9GYSTN"));
        this.baseline = baseline.toString();
        this.origin = css.transformOrigin;
        this.geometrySize = { width: css.width, height: css.height };
        this.className = target.className;
        this.original = { transform: target.style.transform, opacity: target.style.opacity };
        this.written = { ...this.original };
        this.state = {
            bindings: new Map(),
            entries: new Map(),
            rest: new Map(transformProperties.map((property) => [
                keyOf(property),
                {
                    property,
                    value: property === 'opacity' ? Number(css.opacity) : identity(property),
                },
            ])),
        };
    }
    hasOnlyLayoutTransform(layer) {
        this.assert();
        const transform = (property) => isTransform(property) && property !== 'opacity';
        return (new this.runtime.view.DOMMatrix(this.baseline).isIdentity &&
            [...this.state.entries.values(), ...this.state.bindings.values()].every((entry) => !transform(entry.property) || entry.layer === layer) &&
            [...this.state.rest].every(([key, entry]) => !transform(entry.property) ||
                key === keyOf(entry.property, layer) ||
                entry.value === identity(entry.property)));
    }
    paintedLayoutTime(owner, layer, estimate, captured) {
        // Browser transform interpolation can be more precise than its exposed timeline
        // tick. Match the two painted axes to the private FLIP track before pausing it.
        if (!this.hasOnlyLayoutTransform(layer))
            return estimate;
        const css = captured ?? this.runtime.view.getComputedStyle(this.target).transform;
        const matrix = new this.runtime.view.DOMMatrix(css === 'none' ? undefined : css);
        const axes = ['x', 'y'].flatMap((axis) => {
            const entry = this.state.entries.get(keyOf(axis, layer));
            return entry?.owner === owner
                ? [{ points: entry.points, painted: axis === 'x' ? matrix.e : matrix.f }]
                : [];
        });
        const distance = (at) => Math.hypot(...axes.map(({ points, painted }) => sampled(points, at) - painted));
        let best = estimate, error = distance(estimate);
        for (const { points, painted } of axes) {
            for (let i = 1; i < points.length; i++) {
                const from = points[i - 1], to = points[i];
                const fraction = (painted - from.value) / (to.value - from.value);
                if (!(fraction >= 0 && fraction <= 1) || from.time === to.time)
                    continue;
                const at = from.time + fraction * (to.time - from.time);
                const next = distance(at);
                // Springs may visit the same point more than once. Prefer the nearest
                // timeline tick when the difference falls below CSS matrix precision.
                if (next < error - 0.00001 ||
                    (Math.abs(next - error) <= 0.00001 &&
                        Math.abs(at - estimate) < Math.abs(best - estimate))) {
                    best = at;
                    error = next;
                }
            }
        }
        return best;
    }
    assert(allowGeometry = false) {
        const { target, runtime } = this;
        if (this.disposed || !target.isConnected || target.ownerDocument !== runtime.document)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The motion surface is unavailable.' : joltErrorCode("J1WTXRX"));
        const css = runtime.view.getComputedStyle(target);
        // Border-width motion changes a content-box surface's used size and pivot.
        // That is our own geometry change, not an external transform mutation.
        const ownsGeometry = this.geometryLeases.size > 0 ||
            [...this.paint.keys()].some((name) => name.endsWith('-width'));
        const changes = [];
        const changed = (property, previous, current) => {
            if (previous !== current)
                changes.push({ property, previous, current });
        };
        changed('class', this.className, target.className);
        if (!allowGeometry && !ownsGeometry && css.transformOrigin !== this.origin) {
            changed('transform-origin', this.origin, css.transformOrigin);
            changed('width', this.geometrySize.width, css.width);
            changed('height', this.geometrySize.height, css.height);
        }
        for (const property of ['translate', 'rotate', 'scale'])
            changed(property, 'none', css[property]);
        const foreign = target
            .getAnimations()
            .filter((animation) => animation !== this.effect);
        if (foreign.length)
            changed('animations', 'none', foreign.map((animation) => animation.id || animation.constructor.name).join(', '));
        for (const property of ['transform', 'opacity']) {
            changed(property, this.written[property], target.style[property]);
            changed(`${property} priority`, '', target.style.getPropertyPriority(property));
        }
        for (const [property, held] of this.paint) {
            changed(property, held.written, target.style.getPropertyValue(property));
            changed(`${property} priority`, '', target.style.getPropertyPriority(property));
        }
        if (changes.length)
            throw surfaceConflict(target, changes);
        if (ownsGeometry) {
            this.validateGeometry(css);
            // A live frame can run before ResizeObserver delivery. Accept only the
            // declared geometry change here; the other ownership guards still apply.
            this.origin = css.transformOrigin;
            this.geometrySize = { width: css.width, height: css.height };
        }
        return css;
    }
    validateGeometry(css) {
        if (['inline', 'none', 'contents'].includes(css.display) ||
            css.transitionDuration.split(',').some((v) => parseFloat(v) > 0) ||
            parseFloat(css.transformOrigin.split(' ')[2] ?? '0') !== 0)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Geometry refresh needs a transformable 2D box without CSS transitions.' : joltErrorCode("J6F4ZBE"));
    }
    refreshGeometry() {
        const css = this.assert(true);
        this.validateGeometry(css);
        // The browser applies the new pivot to the existing transform effect. Its
        // keyframes, logical values, velocity and animation clock need no rebuild.
        this.origin = css.transformOrigin;
        this.geometrySize = { width: css.width, height: css.height };
    }
    observeGeometry() {
        this.refreshGeometry();
        const token = {};
        this.geometryLeases.add(token);
        if (!this.geometryObserver) {
            this.geometryObserver = new this.runtime.view.ResizeObserver(() => {
                if (this.disposed)
                    return;
                try {
                    this.refreshGeometry();
                }
                catch (error) {
                    this.runtime.release(this.target);
                    this.runtime.view.reportError(error);
                }
            });
            this.geometryObserver.observe(this.target, { box: 'border-box' });
        }
        return {
            dispose: () => {
                if (this.geometryLeases.has(token) && !this.disposed && this.target.isConnected)
                    this.origin = this.runtime.view.getComputedStyle(this.target).transformOrigin;
                if (!this.geometryLeases.delete(token))
                    return;
                if (!this.geometryLeases.size) {
                    this.geometryObserver?.disconnect();
                    this.geometryObserver = undefined;
                }
            },
        };
    }
    snapshot(state, at, controls = new Map()) {
        return [...state.entries.values()].map((entry) => {
            const control = controls.get(entry.owner);
            return {
                property: entry.property,
                points: entry.points,
                time: control?.time ?? entry.owner.time(at),
                paused: control
                    ? control.paused || !!control.pending
                    : entry.owner.paused || entry.owner.pending,
            };
        });
    }
    prepare(state, at, controls) {
        this.assert();
        if (state.bindings.size) {
            const current = formatPose(poseAt(this.snapshot(state, at, controls), this.rest(state)), this.baseline);
            const nodes = [...state.bindings.values()].map((e) => this.runtime.scrollOps?.binding(e.source, e.property));
            const first = nodes[0];
            const Timeline = this.runtime.view.ScrollTimeline;
            if (Timeline &&
                this.runtime.view.CSS.supports('animation-range-start', '1px') &&
                first?.native &&
                nodes.every((n) => n?.native &&
                    // Singular scale endpoints fail to interpolate on WebKit's scroll timeline.
                    // Keep these mappings on the existing scheduler, including signed scales.
                    !(n.property.startsWith('scale') && n.points.some((point) => point.value <= 0)) &&
                    n.scroll === first.scroll &&
                    n.range[0] === first.range[0] &&
                    n.range[1] === first.range[1]) &&
                [...state.entries.values()].every((e) => {
                    const c = controls.get(e.owner);
                    return c ? c.paused || c.pending : e.owner.paused || e.owner.pending;
                })) {
                const values = nodes;
                const rests = [
                    ...state.rest.values(),
                    ...values
                        .filter((n) => n.spatiallyReduced)
                        .map((n) => ({ property: n.property, value: n.get() })),
                ];
                const entries = [
                    ...this.snapshot(state, at, controls),
                    ...values
                        .filter((n) => !n.spatiallyReduced)
                        .map((n) => ({
                        property: n.property,
                        points: n.points,
                        time: 0,
                        paused: false,
                    })),
                ];
                const compiled = compose(entries, rests, this.baseline, this.runtime.maxKeyframes);
                let animation;
                try {
                    if (compiled.frames.length) {
                        animation = new this.runtime.view.Animation(new this.runtime.view.KeyframeEffect(this.target, compiled.frames, {
                            duration: 'auto',
                            fill: 'both',
                            easing: 'linear',
                        }), new Timeline({ source: first.scroll.element, axis: first.scroll.axis }));
                        const ranged = animation;
                        if (!('rangeStart' in animation))
                            throw new Error(process.env.NODE_ENV !== 'production' ? 'Animation ranges are unsupported.' : joltErrorCode("JLBOVMA"));
                        // Chrome 133 on Android reads a bare px range in device pixels; calc() keeps CSS px.
                        ranged.rangeStart = `calc(0% + ${first.range[0]}px)`;
                        ranged.rangeEnd = `calc(0% + ${first.range[1]}px)`;
                        void animation.finished.catch(() => { });
                    }
                    return { ...compiled, ...current, animation, path: 'scroll-timeline' };
                }
                catch {
                    animation?.cancel();
                }
            }
            return {
                ...current,
                duration: 0,
                frames: [],
                animation: undefined,
                path: 'scheduler',
            };
        }
        const result = compose(this.snapshot(state, at, controls), [...state.rest.values()], this.baseline, this.runtime.maxKeyframes, this.runtime.linearEasing);
        const animation = result.duration > 0
            ? new this.runtime.view.Animation(new this.runtime.view.KeyframeEffect(this.target, result.frames, {
                duration: result.duration,
                fill: 'both',
                easing: 'linear',
            }), this.runtime.document.timeline)
            : undefined;
        if (animation)
            void animation.finished.catch(() => { });
        return { ...result, animation, path: 'finite' };
    }
    commit(state, prepared) {
        const previous = this.effect;
        this.write(prepared);
        this.state = state;
        this.effect = prepared.animation;
        this.path = prepared.path;
        this.frameCount = prepared.frames.length;
        this.rebuilds++;
        owners.set(this.target, this);
        previous?.cancel();
        if (this.effect && this.path !== 'scroll-timeline') {
            const animation = this.effect;
            void animation.finished.then(() => {
                if (this.effect !== animation || this.disposed)
                    return;
                this.effect = undefined;
                animation.cancel();
            }, () => { });
        }
    }
    restore() {
        this.disposed = true;
        this.geometryObserver?.disconnect();
        this.geometryObserver = undefined;
        this.geometryLeases.clear();
        this.effect?.cancel();
        this.effect = undefined;
        for (const property of ['transform', 'opacity'])
            if (this.target.style[property] === this.written[property] &&
                !this.target.style.getPropertyPriority(property))
                this.target.style[property] = this.original[property];
        for (const [name, held] of this.paint)
            if (this.target.style.getPropertyValue(name) === held.written &&
                !this.target.style.getPropertyPriority(name)) {
                if (held.original)
                    this.target.style.setProperty(name, held.original, held.priority);
                else
                    this.target.style.removeProperty(name);
            }
        this.paint.clear();
        this.runtime.scheduler.remove(this.task);
        for (const entry of this.state.bindings.values())
            entry.cleanup?.();
        this.state.bindings.clear();
        this.state.entries.clear();
        this.state.rest.clear();
        if (owners.get(this.target) === this)
            owners.delete(this.target);
    }
}
export class Owner {
    runtime;
    duration;
    diagnosticReason;
    finished;
    ready;
    entries = new Set();
    clock;
    pending;
    paused = false;
    settled = false;
    complete = true;
    held = 0;
    anchor;
    end;
    resolve;
    resolveReady;
    notify;
    arrive;
    arrived = false;
    cancelArrival;
    feedback;
    constructor(runtime, duration, at) {
        this.runtime = runtime;
        this.duration = duration;
        this.anchor = at;
        this.end = duration;
        this.pending = runtime.document.timeline.currentTime === null;
        this.finished = new Promise((resolve) => {
            this.resolve = resolve;
        });
        this.ready = new Promise((resolve) => {
            this.resolveReady = resolve;
        });
        this.notify = registerPlayback(this, () => ({
            time: this.time(),
            duration: this.duration,
            paused: this.paused,
            ready: !this.pending,
            settled: this.settled,
            completed: this.complete && this.settled,
        }));
        setArrival(this, new Promise((resolve) => {
            this.arrive = resolve;
        }));
        setArrivalTiming(this, {
            read: () => ({
                remaining: this.pending
                    ? undefined
                    : Math.max(0, this.arrivalTime() - this.time()),
                paused: this.paused,
                arrived: this.arrived,
            }),
            subscribe: (callback) => playbackSource(this).subscribe(callback),
        });
        runtime.rememberPlayback(this);
    }
    time(at) {
        if (this.settled || this.pending || this.paused)
            return this.held;
        at ??= this.runtime.now();
        // The default DocumentTimeline and performance clock share the document's
        // origin. Project its resolved start time to this command, rather than using
        // the previous rendering tick during a long input task (notably WebKit).
        const start = typeof this.clock?.startTime === 'number'
            ? this.clock.startTime
            : this.anchor - this.held;
        return Math.max(0, Math.min(this.duration, at - start));
    }
    get progress() {
        if (!Number.isFinite(this.duration))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Progress requires a finite animation.' : joltErrorCode("JX519IW"));
        return this.settled && this.complete
            ? 1
            : this.duration
                ? this.time() / this.duration
                : this.settled
                    ? 1
                    : 0;
    }
    set progress(value) {
        validateProgress(value, this.duration);
        this.feedback?.seek(this.duration * value);
        if (!this.settled)
            this.runtime.control(this, {
                time: this.duration * value,
                paused: this.paused,
                pending: this.pending,
            });
    }
    pause() {
        if (!this.settled && !this.paused)
            this.runtime.control(this, {
                time: this.time(),
                paused: true,
                pending: this.pending,
            });
    }
    play() {
        if (!this.settled && this.paused)
            this.runtime.control(this, {
                time: this.held,
                paused: false,
                pending: this.pending,
            });
    }
    stop(properties, options) {
        if (!this.settled)
            this.runtime.stopOwner(this, properties, options);
    }
    then(onfulfilled, onrejected) {
        return this.finished.then(onfulfilled, onrejected);
    }
    prepare(control, at) {
        if (!this.duration)
            return undefined;
        const clock = new this.runtime.view.Animation(new this.runtime.view.KeyframeEffect(null, [], {
            ...clockTiming(this.end),
            fill: 'both',
        }), this.runtime.document.timeline);
        void clock.finished.catch(() => { });
        try {
            if (control.paused || control.pending) {
                clock.pause();
                clock.currentTime = control.time;
            }
            else {
                clock.play();
                clock.startTime = at - control.time;
            }
        }
        catch (error) {
            clock.cancel();
            throw error;
        }
        return clock;
    }
    apply(control, at, clock) {
        const previous = this.clock;
        this.held = control.time;
        this.anchor = at;
        this.paused = control.paused;
        this.pending = !!control.pending;
        this.clock = clock;
        previous?.cancel();
        this.watch();
        if (!this.pending)
            this.resolveReady();
        this.notify();
    }
    arrivalTime() {
        return Math.max(0, ...[...this.entries].map((e) => e.track.arrival));
    }
    scheduleArrival() {
        this.cancelArrival?.();
        this.cancelArrival = undefined;
        if (this.arrived || this.settled || this.paused || this.pending)
            return;
        const remaining = this.arrivalTime() - this.time();
        if (remaining <= 0) {
            this.arrived = true;
            this.arrive();
            this.notify();
        }
        else if (Number.isFinite(remaining)) {
            const id = this.runtime.view.setTimeout(() => this.scheduleArrival(), Math.min(remaining, 2_147_483_647));
            this.cancelArrival = () => this.runtime.view.clearTimeout(id);
        }
    }
    watch() {
        if (this.clock)
            void this.clock.finished.then(() => {
                if (!this.settled &&
                    !this.paused &&
                    !this.pending &&
                    this.clock?.playState === 'finished')
                    this.runtime.completeOwner(this);
            }, () => { });
    }
    refresh(at) {
        if (this.settled)
            return;
        this.end = Math.max(0, ...[...this.entries].map((e) => e.track.end));
        this.notify();
        this.scheduleArrival();
        if (!this.entries.size)
            this.settle(this.complete, at);
        else {
            this.clock?.effect?.updateTiming(clockTiming(this.end));
            this.watch();
            if (!this.paused && !this.pending && this.time(at) >= this.end)
                queueMicrotask(() => {
                    if (!this.settled && !this.paused && !this.pending && this.time() >= this.end)
                        this.runtime.completeOwner(this);
                });
        }
    }
    settle(completed, at) {
        if (this.settled)
            return;
        this.held = this.time(at);
        this.settled = true;
        this.complete = completed;
        this.clock?.cancel();
        this.clock = undefined;
        this.entries.clear();
        this.cancelArrival?.();
        this.cancelArrival = undefined;
        this.arrived = true;
        this.arrive();
        this.notify();
        this.feedback = undefined;
        this.resolveReady();
        this.resolve(completed);
        this.runtime.forget(this);
        // A retained terminal handle must not keep the document/context alive.
        this.runtime = undefined;
    }
}
/** Internal implementation. Package exports and framework adapters are separate work. */
export class WebRuntime {
    document;
    sharedLayouts = new Map();
    nextShared = 0;
    diagnostic;
    scopes = new Set();
    resourceOwners = new WeakMap();
    pointerFollowers = new Set();
    renderActivities = new Set();
    propertyResources = new Set();
    viewportEntrances = new Set();
    preferenceListeners = new Set();
    preferenceTask = { update: () => this.preferenceChanged() };
    view;
    maxKeyframes;
    /** Whether the browser parses CSS `linear()` easing, for springs as two keyframes. */
    linearEasing;
    settings;
    presets = new Map();
    surfaces = new Map();
    animations = new Set();
    ownership = createOwnership();
    observers = new Map();
    presses = new Map();
    interactions = new Map();
    gestureInputs = new WeakMap();
    zoomInputs = new WeakMap();
    headerInputs = new WeakMap();
    reorderInputs = new WeakMap();
    drags = new Map();
    sizes = new Map();
    heldLayoutNodes = new WeakMap();
    layouts = new Map();
    contactTransforms = new WeakMap();
    captureLayoutContact = (event) => {
        if (!event.isPrimary || event.button !== 0)
            return;
        // A consumer can create its drag in target capture. Sample the hit branch before
        // those writes; the passive read never takes ownership of unclaimed contacts.
        let transforms;
        for (const node of event.composedPath()) {
            if (!(node instanceof this.view.HTMLElement))
                continue;
            const owner = this.layoutFor(node)?.translation(node);
            if (owner instanceof Owner && !owner.paused && !owner.settled) {
                transforms ??= new WeakMap();
                transforms.set(owner, this.view.getComputedStyle(node).transform);
            }
        }
        if (transforms)
            this.contactTransforms.set(event, transforms);
    };
    nextLayout = 0;
    nextInteraction = 0;
    preference;
    reported;
    disposed = false;
    pendingFrame;
    scheduler;
    values;
    playbacks;
    paths = new Map();
    listControllers = new Map();
    itemAnimations = new Set();
    behaviorControllers = new Set();
    rigControllers = new Set();
    stateControllers = new Set();
    groups = new Set();
    groupVisibility = new Set();
    timers;
    valueTracks = new Set();
    valueStates = new Map();
    valueOps;
    valuePlayer;
    /** Ends value bindings; installed with the first one. */
    unbinding;
    scrollOps;
    valueTask = {
        update: () => {
            this.valueOps.sampleValues(this);
            return [...this.valueTracks.values()].some((e) => e.source.observed && !e.owner.paused && !e.owner.pending && !e.owner.settled);
        },
    };
    scrollSources = new Set();
    scrollLinks = new Map();
    nodes;
    visibility = () => {
        this.scheduler.hidden(this.document.hidden);
        this.timers.visibilityChanged();
        for (const change of this.groupVisibility)
            change();
        if (this.document.hidden)
            this.scheduleLoops();
        else
            this.renewLoops(true);
    };
    loopTimer;
    report = (error) => this.view.reportError(error);
    constructor(document, options = {}, shared) {
        this.document = document;
        attach(this, { engine: this });
        const view = document?.defaultView;
        if (!view)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A live document is required to create the Web runtime.' : joltErrorCode("JA3V0KY"));
        this.view = view;
        this.scheduler =
            shared?.scheduler ??
                new FrameScheduler({
                    now: () => this.now(),
                    request: (callback) => this.view.requestAnimationFrame(callback),
                    cancel: (id) => this.view.cancelAnimationFrame(id),
                    error: this.report,
                });
        this.values = shared?.values ?? new Set();
        this.nodes = shared?.nodes ?? new WeakMap();
        this.playbacks = shared?.playbacks ?? new WeakSet();
        this.valuePlayer = shared?.valuePlayer;
        this.timers = new ContextTimers(this.view, () => this.scheduler.now(), () => this.document.hidden);
        if (!this.view.Animation || !this.view.KeyframeEffect || !document.timeline)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Web Animations API is required.' : joltErrorCode("JWJZ5WL"));
        this.settings = this.validate(options, { timeScale: 1, reducedMotion: 'user' });
        this.maxKeyframes = options.maxKeyframes ?? 6001;
        this.linearEasing = !!this.view.CSS?.supports?.('animation-timing-function', 'linear(0, 1)');
        if (!Number.isSafeInteger(this.maxKeyframes) ||
            this.maxKeyframes < 2 ||
            this.maxKeyframes > 60001)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'maxKeyframes must be an integer from 2 to 60001.' : joltErrorCode("JFSNVYN"));
        this.preference = this.view.matchMedia('(prefers-reduced-motion: reduce)');
        this.reported = this.effective();
        this.preference.addEventListener('change', this.preferenceChanged);
        this.document.addEventListener('visibilitychange', this.visibility);
        this.visibility();
        for (const [name, preset] of Object.entries(builtins)) {
            if (Object.keys(preset.keyframes).every((p) => p === 'scale' || properties.includes(p)))
                this.presets.set(name, this.copyPreset(preset));
        }
    }
    valueSystem() {
        const ops = this.valueOps ?? this.valuePlayer;
        if (!ops)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a live mutable motion value owned by this runtime.' : joltErrorCode("J4MIKMN"));
        return ops;
    }
    /** The live input value behind a handle of this runtime. */
    mutable(target) {
        const node = this.nodes.get(target);
        if (!node || !('playback' in node) || node.disposed)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a live mutable motion value owned by this runtime.' : joltErrorCode("J4MIKMN"));
        return node;
    }
    /** The surface of a target, created on first use. */
    surfaceOf(target) {
        return this.surfaces.get(target) ?? new Surface(this, target);
    }
    now() {
        return this.view.performance.now();
    }
    assert() {
        if (this.disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The Web runtime is disposed.' : joltErrorCode("J2OLFTD"));
    }
    effective() {
        return (this.settings.reducedMotion === 'always' ||
            (this.settings.reducedMotion === 'user' && this.preference.matches));
    }
    reduced() {
        const reduced = this.effective();
        if (reduced !== this.reported)
            this.scheduler.add(this.preferenceTask);
        return reduced;
    }
    reducedMotion() {
        this.assert();
        return this.reduced();
    }
    onReducedMotion(listener) {
        this.assert();
        if (typeof listener !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a reduced-motion listener.' : joltErrorCode("JNZHNJJ"));
        let previous = this.reduced();
        const changed = () => {
            const next = this.reduced();
            if (next === previous)
                return;
            previous = next;
            try {
                listener(next);
            }
            catch (error) {
                this.report(error);
            }
        };
        return this.watchPreference(changed);
    }
    validate(options, current) {
        if (!options || typeof options !== 'object')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected runtime options.' : joltErrorCode("JVGFL3B"));
        const timeScale = options.timeScale ?? current.timeScale, reducedMotion = options.reducedMotion ?? current.reducedMotion;
        if (!Number.isFinite(timeScale) || timeScale <= 0)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'timeScale must be positive and finite.' : joltErrorCode("JPEPOXD"));
        if (!['user', 'always', 'never'].includes(reducedMotion))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid reduced-motion policy.' : joltErrorCode("J0GRMSN"));
        return { timeScale, reducedMotion };
    }
    configure(options) {
        this.assert();
        this.settings = this.validate(options, this.settings);
        this.preferenceChanged();
    }
    scope(setup) {
        this.assert();
        if (setup !== undefined && typeof setup !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected scope setup.' : joltErrorCode("JB9COHQ"));
        const scope = createWebScope(this, { engine: this }, this.resourceOwners, () => this.scopes.delete(scope), (reason, resource) => {
            this.diagnostic?.record({
                reason,
                time: this.now(),
                scope: this.diagnostic.id(scope),
                owner: resource && this.diagnostic.id(resource),
            });
        });
        this.scopes.add(scope);
        try {
            const result = setup?.(scope);
            if (result && typeof result.then === 'function')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Web motion setup must be synchronous.' : joltErrorCode("JHL2XC7"));
        }
        catch (error) {
            try {
                scope.dispose();
            }
            catch (cleanup) {
                throw new AggregateError([error, cleanup], 'Web scope setup and cleanup failed.');
            }
            throw error;
        }
        return scope;
    }
    diagnosticEvent(reason, owner, target, property, layer) {
        const diagnostic = this.diagnostic;
        if (diagnostic)
            diagnostic.record({
                reason,
                time: this.now(),
                owner: owner && diagnostic.id(owner),
                target: target && diagnostic.id(target),
                property,
                layer,
            });
    }
    watchPreference = (listener) => {
        this.preferenceListeners.add(listener);
        return () => {
            this.preferenceListeners.delete(listener);
        };
    };
    copyPreset(preset) {
        const copy = (v) => Array.isArray(v)
            ? v.map(copy)
            : v && typeof v === 'object'
                ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)]))
                : v;
        return copy(preset);
    }
    /** Validate keyframes and options the way `play()` prepares them, without playing. */
    check(animation, options) {
        prepare(animation, options, this.presets, 1);
    }
    definePreset(name, preset) {
        this.assert();
        if (!name || Object.hasOwn(builtins, name))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A custom preset needs a new nonempty name.' : joltErrorCode("JK0U5YT"));
        const copied = this.copyPreset(preset);
        prepare(copied.keyframes, copied.transition, this.presets, 1, true);
        this.presets.set(name, copied);
    }
    targets(target) {
        const result = Array.isArray(target) ? [...target] : [target];
        if (new Set(result).size !== result.length)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Duplicate animation targets are unsupported.' : joltErrorCode("JCL8IHB"));
        for (const element of result)
            if (!(element instanceof this.view.HTMLElement) ||
                element.ownerDocument !== this.document ||
                !element.isConnected)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Targets must be mounted HTML elements in this runtime document.' : joltErrorCode("JL4O0UL"));
        return result;
    }
    refresh(target) {
        this.assert();
        this.targets(target);
        const surface = this.surfaces.get(target);
        if (!surface)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Claim the motion surface before refreshing its geometry.' : joltErrorCode("JQTPBMD"));
        surface.refreshGeometry();
    }
    observeGeometry(target) {
        this.assert();
        this.targets(target);
        const surface = this.surfaces.get(target);
        if (!surface)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Claim the motion surface before observing its geometry.' : joltErrorCode("JLK87N7"));
        return surface.observeGeometry();
    }
    geometryLease(target) {
        let surface = this.surfaces.get(target);
        if (!surface) {
            surface = new Surface(this, target);
            this.transaction(new Map([[surface, clone(surface.state)]]), this.now());
        }
        return surface.observeGeometry();
    }
    rememberPlayback(animation) {
        this.playbacks.add(animation);
    }
    animate(target, animation, options) {
        if (typeof animation === 'number' ||
            Array.isArray(animation) ||
            this.nodes.has(target))
            return this.valueSystem().animateValue(this, target, animation, options);
        return this.play(target, animation, options, undefined, undefined, true);
    }
    sequence(steps) {
        return this.group(steps, false);
    }
    timeline(steps) {
        return this.group(steps, true);
    }
    group(steps, controlled) {
        this.assert();
        const seeds = new Map(), claimed = new Map();
        const prepared = sequenceSteps(steps, controlled, (input, animation, options) => {
            if (typeof animation === 'number' ||
                Array.isArray(animation) ||
                this.nodes.has(input)) {
                if (!controlled)
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Numeric tuple steps belong to timeline(); sequence can use a value factory.' : joltErrorCode("JK3TOWY"));
                return this.valueSystem().valueStep(this, input, animation, options);
            }
            const targets = this.targets(input), plans = prepare(animation, options, this.presets, targets.length);
            this.compileElements(targets, plans, this.now());
            for (let index = 0; index < targets.length; index++) {
                const target = targets[index], used = claimed.get(target) ?? new Set(), initial = seeds.get(target) ?? [];
                for (const plan of plans[index]) {
                    const first = plan.frames[0];
                    if (!used.has(plan.property) &&
                        first !== null &&
                        first !== undefined &&
                        !plan.relative &&
                        plan.layer === undefined)
                        initial.push({
                            ...plan,
                            frames: [first, first],
                            path: undefined,
                            transition: {
                                curve: {
                                    type: 'tween',
                                    duration: 0,
                                    ease: [(t) => t],
                                    times: undefined,
                                },
                                delay: 0,
                                repeat: 0,
                                reverse: false,
                            },
                        });
                    used.add(plan.property);
                }
                claimed.set(target, used);
                seeds.set(target, initial);
            }
            return () => this.play(targets, {}, undefined, undefined, plans);
        });
        // Every descriptor is checked before applying any hidden starting state.
        for (const [target, plans] of seeds)
            if (plans.length)
                this.play(target, {}, undefined, undefined, [plans]);
        const animation = composePrepared(prepared, controlled, {
            driver: {
                now: () => this.scheduler.now(),
                after: (ms, callback) => this.timers.after(ms, callback),
            },
            slowdown: 1 / this.settings.timeScale,
            active: () => !this.document.hidden,
            cancelled: () => this.disposed,
        });
        if (this.disposed) {
            animation.stop();
            return animation;
        }
        this.groups.add(animation);
        this.rememberPlayback(animation);
        let held = false;
        const visibility = () => {
            if (!controlled)
                return;
            const handle = animation;
            if (this.document.hidden && !handle.paused) {
                held = true;
                handle.pause();
            }
            else if (!this.document.hidden && held) {
                held = false;
                handle.play();
            }
        };
        this.groupVisibility.add(visibility);
        visibility();
        const done = () => {
            this.groups.delete(animation);
            this.groupVisibility.delete(visibility);
        };
        void animation.finished.then(done, done);
        return animation;
    }
    compileElements(targets, plans, at) {
        const compiled = [];
        for (let i = 0; i < targets.length; i++) {
            const element = targets[i];
            const surface = this.surfaceOf(element);
            surface.assert();
            const paths = new Map();
            const tracks = plans[i].map((plan) => {
                const key = keyOf(plan.property, plan.layer), old = surface.state.entries.get(key);
                const time = old?.owner.time(at) ?? 0;
                const from = old
                    ? old.track.valueAt(time)
                    : (surface.state.bindings.get(key)?.source.get() ??
                        surface.state.rest.get(key)?.value ??
                        (plan.layer === undefined
                            ? readProperty(element, plan.property)
                            : identity(plan.property)));
                const velocity = old
                    ? !old.owner.paused && !old.owner.pending
                        ? old.track.velocityAt(time)
                        : 0
                    : (surface.state.bindings.get(key)?.source.getVelocity() ?? 0);
                const values = plan.frames.map((input) => {
                    const value = input === null
                        ? null
                        : resolveProperty(element, plan.property, plan.source, input);
                    return value === null
                        ? from
                        : plan.relative && !isColor(plan.property)
                            ? multiplicative(plan.property)
                                ? from * value
                                : from + value
                            : value;
                });
                if (plan.path && !paths.has(plan.path))
                    paths.set(plan.path, compilePath(plan.path, plan.transition, {
                        timeScale: this.settings.timeScale,
                        reducedMotion: this.reduced(),
                    }));
                const track = plan.path
                    ? paths.get(plan.path)(plan.property, plan.relative ? from : 0)
                    : createTrack(coreProperty(plan.property), values, plan.transition, velocity, {
                        timeScale: this.settings.timeScale,
                        reducedMotion: this.reduced(),
                    });
                const bounded = limitRigTrack(track, plan.range);
                return {
                    plan,
                    track: bounded,
                    points: endless(bounded) ? [] : flatten(bounded, this.maxKeyframes),
                };
            });
            compiled.push({ surface, plans: tracks });
        }
        return compiled;
    }
    play(target, animation, options, privateLayer, prepared, loops = false) {
        this.assert();
        const targets = this.targets(target);
        const plans = prepared ?? prepare(animation, options, this.presets, targets.length, loops);
        if (privateLayer !== undefined)
            for (const tracks of plans)
                for (const plan of tracks)
                    plan.layer = privateLayer;
        const feedback = resolveHaptic(typeof options === 'object' && options.haptic !== undefined
            ? options.haptic
            : typeof animation === 'string'
                ? this.presets.get(animation)?.transition?.haptic
                : undefined);
        const at = this.now(), pending = this.document.timeline.currentTime === null;
        const compiled = this.compileElements(targets, plans, at);
        const owner = new Owner(this, Math.max(0, ...compiled.flatMap((c) => c.plans.map((p) => p.track.end))), at);
        const proposals = new Map();
        for (const { surface, plans: tracks } of compiled) {
            if (!tracks.length)
                continue;
            const state = clone(surface.state);
            for (const { plan, track, points } of tracks) {
                this.ensureRadius(state, surface, plan.property);
                const key = keyOf(plan.property, plan.layer);
                state.entries.delete(key);
                state.bindings.delete(key);
                if (track.end === 0)
                    this.rest(state, key, plan.property, track.to, plan.layer);
                else {
                    state.rest.delete(key);
                    state.entries.set(key, {
                        owner,
                        property: plan.property,
                        layer: plan.layer,
                        track,
                        points,
                    });
                }
            }
            proposals.set(surface, state);
        }
        this.transaction(proposals, at, new Map([[owner, { time: 0, paused: false, pending }]]));
        owner.refresh(at);
        if (feedback && !privateLayer)
            owner.feedback = animationHaptics(owner, compiled.flatMap((c) => c.plans.map((p) => p.track)), feedback, {
                document: this.document,
                reduced: () => this.reduced(),
                after: (ms, action) => this.timers.after(ms, action),
                visibility: (callback) => {
                    this.groupVisibility.add(callback);
                    return () => this.groupVisibility.delete(callback);
                },
            }, () => owner.complete &&
                targets.every((t) => t.isConnected &&
                    t.ownerDocument === this.document &&
                    t.getClientRects().length > 0 &&
                    !t.closest('[inert],[hidden]') &&
                    this.view.getComputedStyle(t).visibility === 'visible'));
        return owner;
    }
    set(target, values) {
        if (typeof values === 'number' || this.nodes.has(target)) {
            const source = this.mutable(target);
            if (typeof values !== 'number')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a finite numeric value.' : joltErrorCode("J9JG3LB"));
            source.set(values);
            return;
        }
        if (!values ||
            typeof values !== 'object' ||
            Object.values(values).some((v) => typeof v !== 'number' && typeof v !== 'string'))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'set() requires one value per property.' : joltErrorCode("J1XLE87"));
        return this.animate(target, values, { duration: 0 });
    }
    layoutFor(node) {
        return node instanceof this.view.HTMLElement && node.parentElement
            ? this.layouts.get(node.parentElement)
            : undefined;
    }
    rest(state, key, property, value, layer) {
        if (layer !== undefined && value === identity(property))
            state.rest.delete(key);
        else
            state.rest.set(key, { property, value });
    }
    ensureRadius(state, surface, property) {
        if (isShadow(property)) {
            for (const sibling of shadowProperties) {
                const key = keyOf(sibling);
                if (!state.rest.has(key) && !state.entries.has(key) && !state.bindings.has(key))
                    state.rest.set(key, {
                        property: sibling,
                        value: readProperty(surface.target, sibling),
                    });
            }
            return;
        }
        if (!isRadius(property))
            return;
        const sibling = `${property.slice(0, -1)}${property.endsWith('X') ? 'Y' : 'X'}`;
        const key = keyOf(sibling);
        if (!state.rest.has(key) && !state.entries.has(key) && !state.bindings.has(key))
            state.rest.set(key, {
                property: sibling,
                value: readProperty(surface.target, sibling),
            });
    }
    transaction(proposals, at, controls = new Map(), removed = 'cancel') {
        const prepared = new Map();
        const clocks = new Map();
        try {
            for (const [surface, state] of proposals) {
                this.windowLoops(state, at, controls);
                prepared.set(surface, surface.prepare(state, at, controls));
            }
            // Construct and validate every effect before changing ownership or old playback.
            for (const data of prepared.values())
                if (data.animation) {
                    data.animation.play();
                    if (data.path !== 'scroll-timeline')
                        data.animation.startTime = at;
                }
            for (const [owner, control] of controls)
                clocks.set(owner, owner.prepare(control, at));
        }
        catch (error) {
            for (const data of prepared.values())
                data.animation?.cancel();
            for (const clock of clocks.values())
                clock?.cancel();
            for (const owner of controls.keys())
                if (!this.animations.has(owner))
                    owner.settle(false, at);
            throw error;
        }
        for (const [owner, control] of controls)
            owner.apply(control, at, clocks.get(owner));
        const affected = new Set(controls.keys());
        for (const [surface, state] of proposals) {
            for (const [key, previous] of surface.state.entries)
                if (state.entries.get(key) !== previous) {
                    if (removed !== 'finish')
                        previous.owner.diagnosticReason =
                            state.entries.has(key) || state.bindings.has(key)
                                ? 'interrupted'
                                : 'stopped';
                    this.diagnosticEvent(state.entries.has(key) || state.bindings.has(key)
                        ? 'interrupted'
                        : removed === 'finish'
                            ? 'completed'
                            : 'stopped', previous.owner, surface.target, previous.property, previous.layer);
                    previous.owner.entries.delete(previous);
                    previous.owner.complete &&= removed === 'finish';
                    affected.add(previous.owner);
                    this.ownership.invalidate(surface.target, [key]);
                }
            for (const [key, entry] of state.entries)
                if (surface.state.entries.get(key) !== entry) {
                    this.diagnosticEvent('claimed', entry.owner, surface.target, entry.property, entry.layer);
                    entry.token = this.ownership.claim(surface.target, key);
                    entry.owner.entries.add(entry);
                    affected.add(entry.owner);
                }
            for (const [key, previous] of surface.state.bindings)
                if (state.bindings.get(key) !== previous ||
                    surface.path !== prepared.get(surface).path) {
                    previous.cleanup?.();
                    if (state.bindings.get(key) !== previous)
                        this.diagnosticEvent(state.entries.has(key) || state.bindings.has(key)
                            ? 'interrupted'
                            : 'released', previous.source, surface.target, previous.property);
                    if (!state.entries.has(key) && !state.bindings.has(key))
                        this.ownership.invalidate(surface.target, [key]);
                }
            for (const [key, entry] of state.bindings)
                if (surface.state.bindings.get(key) !== entry ||
                    surface.path !== prepared.get(surface).path) {
                    if (surface.state.bindings.get(key) !== entry)
                        this.ownership.claim(surface.target, key);
                    if (surface.state.bindings.get(key) !== entry)
                        this.diagnosticEvent('claimed', entry.source, surface.target, entry.property);
                    const ending = () => this.unbinding?.(this, surface, new Map([[key, entry]]));
                    entry.cleanup =
                        prepared.get(surface).path === 'scroll-timeline'
                            ? entry.source.onDispose(ending)
                            : entry.source.listen(() => this.scheduler.add(surface.task), ending);
                }
            surface.commit(state, prepared.get(surface));
            if (state.bindings.size && surface.path !== 'scroll-timeline')
                this.scheduler.add(surface.task);
            else
                this.scheduler.remove(surface.task);
            this.surfaces.set(surface.target, surface);
        }
        for (const owner of affected) {
            if (!owner.settled)
                this.animations.add(owner);
            owner.refresh(at);
        }
        this.observe();
        this.schedulePending();
        this.scheduleLoops();
        for (const drag of this.drags.values())
            drag.refresh();
        for (const links of [...this.scrollLinks.values()])
            for (const link of [...links])
                if (!link.owns())
                    link.dispose();
    }
    /** Give every endless track of a surface the cycles ahead of its clock that fit the budget. */
    windowLoops(state, at, controls) {
        const running = [];
        let finite = 0;
        for (const entry of state.entries.values()) {
            const control = controls.get(entry.owner);
            const held = control
                ? control.paused || !!control.pending
                : entry.owner.paused || entry.owner.pending;
            if (!endless(entry.track)) {
                if (!held)
                    finite += entry.points.length;
                continue;
            }
            const time = control?.time ?? entry.owner.time(at);
            if (held) {
                entry.points = span(entry.track, time, 0, this.maxKeyframes);
                entry.renew = undefined;
            }
            else
                running.push([entry, time]);
        }
        if (!running.length)
            return;
        const room = Math.min(LOOP_KEYFRAMES, Math.max(0, (this.maxKeyframes >> 1) - finite));
        let length = LOOP_WINDOW;
        while (length > 1 &&
            running.reduce((sum, [entry, time]) => sum + entry.track.times.length * cyclesFor(entry.track, time, length), 0) > room)
            length /= 2;
        for (const [entry, time] of running) {
            entry.points = span(entry.track, time, length, this.maxKeyframes);
            entry.renew = (time + entry.points.at(-1).time) / 2;
        }
    }
    scheduleLoops() {
        this.loopTimer?.();
        this.loopTimer = undefined;
        if (this.disposed)
            return;
        const at = this.now();
        let wait = Infinity;
        for (const surface of this.surfaces.values())
            for (const entry of surface.state.entries.values())
                if (entry.renew !== undefined) {
                    wait = Math.min(wait, entry.renew - entry.owner.time(at));
                    const effect = surface.effect;
                    if (this.document.hidden &&
                        surface.path === 'finite' &&
                        typeof effect?.startTime === 'number') {
                        // A pending pause keeps advancing until the next frame; a seek completes it now.
                        const time = at - effect.startTime;
                        effect.pause();
                        effect.currentTime = time;
                    }
                }
        if (wait < Infinity && !this.document.hidden)
            this.loopTimer = this.timers.after(Math.max(0, wait), () => {
                this.loopTimer = undefined;
                this.renewLoops();
            });
    }
    renewLoops(all = false) {
        if (this.disposed)
            return;
        const at = this.now(), proposals = new Map();
        for (const surface of this.surfaces.values())
            if ([...surface.state.entries.values()].some((e) => e.renew !== undefined && (all || e.owner.time(at) >= e.renew - 1)))
                proposals.set(surface, clone(surface.state));
        if (!proposals.size) {
            this.scheduleLoops();
            return;
        }
        try {
            this.transaction(proposals, at);
        }
        catch {
            for (const surface of proposals.keys())
                this.release(surface.target);
        }
    }
    control(owner, control) {
        this.assert();
        const proposals = new Map();
        for (const surface of this.surfaces.values())
            if ([...surface.state.entries.values()].some((e) => e.owner === owner))
                proposals.set(surface, clone(surface.state));
        this.transaction(proposals, this.now(), new Map([[owner, control]]));
        this.valueOps?.sampleValues(this);
        this.valueOps?.scheduleValues(this);
    }
    stopOwner(owner, selected, options) {
        owner.diagnosticReason = 'stopped';
        if (selected?.some((name) => !keyframeProperties.includes(name)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unsupported property to stop.' : joltErrorCode("JIX63NG"));
        const names = selected?.flatMap(expand);
        const matches = (entry) => entry.owner === owner &&
            (!names || names.includes(entry.property)) &&
            (options?.layer === undefined || entry.layer === options.layer);
        for (const [target, surface] of this.surfaces)
            if ([...surface.state.entries.values()].some(matches) && this.unavailable(target))
                this.release(target);
        for (const entry of [...this.valueTracks.values()])
            if (matches(entry))
                this.valueOps.removeValue(this, entry, false);
        this.remove(matches, false);
    }
    completeOwner(owner) {
        if (owner.settled || owner.paused || owner.pending)
            return;
        try {
            for (const entry of [...this.valueTracks.values()])
                if (entry.owner === owner)
                    this.valueOps.removeValue(this, entry, true);
            this.remove((entry) => entry.owner === owner, true);
        }
        catch {
            for (const [target, surface] of this.surfaces)
                if ([...surface.state.entries.values()].some((e) => e.owner === owner))
                    this.release(target);
        }
    }
    stop(target, selected, options) {
        this.assert();
        if (this.nodes.has(target) ||
            (!Array.isArray(target) && !(target instanceof this.view.HTMLElement))) {
            const source = this.mutable(target);
            if (Array.isArray(selected))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Numeric values have named layers, not property keys.' : joltErrorCode("JVGU50P"));
            (this.valueOps ?? this.valuePlayer)?.resetValue(this, source, selected?.layer);
            return;
        }
        if (selected !== undefined && !Array.isArray(selected))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected property keys.' : joltErrorCode("JSB4S24"));
        const targets = new Set(this.targets(target));
        const names = selected?.flatMap(expand);
        if (names?.some((p) => !properties.includes(p)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unsupported property to stop.' : joltErrorCode("JIX63NG"));
        for (const surface of this.surfaces.values())
            if (targets.has(surface.target) && options?.layer === undefined)
                this.unbinding?.(this, surface, new Map([...surface.state.bindings].filter(([, entry]) => !names || names.includes(entry.property))));
        this.remove((entry) => (!names || names.includes(entry.property)) &&
            (options?.layer === undefined || entry.layer === options.layer), false, (surface) => targets.has(surface.target));
    }
    remove(matches, completed, includes = (_surface) => true) {
        const at = this.now(), proposals = new Map();
        for (const surface of this.surfaces.values()) {
            if (!includes(surface))
                continue;
            const state = clone(surface.state);
            for (const [key, entry] of state.entries)
                if (matches(entry) && this.ownership.get(surface.target, key) === entry.token) {
                    state.entries.delete(key);
                    this.rest(state, key, entry.property, completed
                        ? entry.track.to
                        : sampled(entry.points, entry.owner.time(at), 'right', entry.property), entry.layer);
                    proposals.set(surface, state);
                }
        }
        this.transaction(proposals, at, new Map(), completed ? 'finish' : 'cancel');
    }
    preferenceChanged = () => {
        if (this.disposed)
            return;
        this.scheduler.remove(this.preferenceTask);
        const reduced = this.effective();
        const changed = reduced !== this.reported;
        this.reported = reduced;
        // Resources can read MediaQueryList.matches before its change event, and a
        // change reverted before the next rendering update may dispatch no event at
        // all (Firefox). reduced() then schedules this pass for the next frame, and
        // listeners run even when the preference ends at the last reported value.
        for (const listener of [...this.preferenceListeners])
            listener();
        if (!changed)
            return;
        if (reduced)
            this.diagnosticEvent('reduced-motion');
        for (const value of this.values)
            value.preferenceChanged?.();
        for (const size of this.sizes.values())
            size.reduced();
        if (reduced) {
            try {
                this.remove((entry) => entry.property !== 'opacity' && !isColor(entry.property), true);
            }
            catch {
                for (const target of [...this.surfaces.keys()])
                    this.release(target);
            }
        }
        const scroll = new Map();
        for (const surface of this.surfaces.values())
            if ([...surface.state.bindings.values()].some((e) => this.scrollOps?.linked(e.source)))
                scroll.set(surface, clone(surface.state));
        if (scroll.size)
            this.transaction(scroll, this.now());
    };
    schedulePending() {
        if (this.pendingFrame !== undefined || ![...this.animations].some((a) => a.pending))
            return;
        const task = {
            update: () => {
                this.pendingFrame = undefined;
                if (this.disposed)
                    return;
                if (this.document.timeline.currentTime === null) {
                    this.schedulePending();
                    return;
                }
                const at = this.now(), controls = new Map();
                for (const owner of this.animations)
                    if (owner.pending)
                        controls.set(owner, {
                            time: owner.time(at),
                            paused: owner.paused,
                            pending: false,
                        });
                const proposals = new Map();
                for (const surface of this.surfaces.values())
                    if ([...surface.state.entries.values()].some((e) => controls.has(e.owner)))
                        proposals.set(surface, clone(surface.state));
                try {
                    this.transaction(proposals, at, controls);
                }
                catch {
                    for (const surface of proposals.keys())
                        this.release(surface.target);
                }
            },
        };
        this.pendingFrame = task;
        this.scheduler.add(task);
    }
    observe() {
        const roots = new Set();
        if (this.paths.size ||
            this.drags.size ||
            this.interactions.size ||
            this.surfaces.size ||
            this.scrollSources.size ||
            this.layouts.size ||
            this.sharedLayouts.size)
            roots.add(this.document);
        for (const target of this.interactions.keys())
            roots.add(target.getRootNode());
        for (const target of this.drags.keys())
            roots.add(target.getRootNode());
        for (const target of this.paths.keys())
            roots.add(target.getRootNode());
        for (const source of this.scrollSources)
            roots.add(source.element.getRootNode());
        for (const surface of this.surfaces.values())
            roots.add(surface.target.getRootNode());
        for (const [root, observer] of this.observers)
            if (!roots.has(root)) {
                observer.disconnect();
                this.observers.delete(root);
            }
        for (const root of roots)
            if (!this.observers.has(root)) {
                const observer = new this.view.MutationObserver(() => {
                    for (const [target, drawing] of this.paths)
                        if (!target.isConnected || target.ownerDocument !== this.document)
                            drawing.dispose();
                    for (const [container, shared] of this.sharedLayouts)
                        if (!container.isConnected || container.ownerDocument !== this.document)
                            shared.dispose();
                    for (const [target, layout] of this.layouts)
                        if (!target.isConnected ||
                            target.ownerDocument !== this.document ||
                            !target.getClientRects().length)
                            layout.stop();
                    for (const source of [...this.scrollSources])
                        if (!source.element.isConnected ||
                            source.element.ownerDocument !== this.document)
                            source.dispose();
                    for (const target of [...this.surfaces.keys()])
                        if (this.unavailable(target))
                            this.release(target, true);
                    for (const entries of [...this.interactions.values()])
                        for (const refresh of [...entries.values()])
                            refresh();
                    for (const press of this.presses.values())
                        press.refresh();
                    for (const drag of this.drags.values())
                        drag.refresh();
                    this.observe();
                });
                observer.observe(root, {
                    childList: true,
                    subtree: true,
                    attributes: true,
                    attributeFilter: [
                        'disabled',
                        'aria-disabled',
                        'aria-busy',
                        'inert',
                        'open',
                        'hidden',
                    ],
                });
                this.observers.set(root, observer);
            }
    }
    /**
     * Detached targets release, and so do mounted targets without a box, unless a
     * controller registered on the target keeps it and the target itself is still a box.
     */
    unavailable(target) {
        return (!target.isConnected ||
            target.ownerDocument !== this.document ||
            (!target.getClientRects().length &&
                !([...(this.interactions.get(target)?.keys() ?? [])].some((resource) => resource.retainUnrendered?.()) && !/^(none|contents)$/.test(this.view.getComputedStyle(target).display))));
    }
    release(target, detached = false) {
        const surface = this.surfaces.get(target);
        // Mark first: controller cleanup can dispose bound values and re-enter unbind.
        if (surface)
            surface.disposed = true;
        for (const resource of [...(this.interactions.get(target)?.keys() ?? [])])
            if (!detached || !resource.retainDetached?.())
                resource.dispose();
        if (this.surfaces.has(target))
            this.diagnosticEvent('released', undefined, target);
        this.layouts.get(target)?.stop();
        this.layouts.delete(target);
        this.sizes.get(target)?.detach();
        this.sizes.delete(target);
        for (const link of [...(this.scrollLinks.get(target) ?? [])])
            link.dispose();
        this.drags.get(target)?.detach();
        this.drags.delete(target);
        this.presses.get(target)?.detach();
        this.presses.delete(target);
        if (!surface)
            return;
        const at = this.now(), affected = new Set();
        for (const entry of surface.state.entries.values()) {
            entry.owner.diagnosticReason = 'released';
            entry.owner.entries.delete(entry);
            entry.owner.complete = false;
            affected.add(entry.owner);
        }
        this.ownership.invalidate(target);
        surface.restore();
        this.surfaces.delete(target);
        for (const owner of affected)
            owner.refresh(at);
        this.observe();
        this.scheduleLoops();
    }
    forget(owner) {
        this.diagnosticEvent(owner.complete ? 'completed' : (owner.diagnosticReason ?? 'interrupted'), owner);
        this.animations.delete(owner);
        if (this.pendingFrame !== undefined && ![...this.animations].some((a) => a.pending)) {
            this.scheduler.remove(this.pendingFrame);
            this.pendingFrame = undefined;
        }
    }
    /** Internal diagnostics for conformance fixtures, not a frame subscription. */
    inspect(target) {
        const surface = this.surfaces.get(target), at = this.now();
        return {
            scopes: this.scopes.size,
            paths: this.paths.size,
            itemAnimations: this.itemAnimations.size,
            groups: this.groups.size,
            timers: this.timers.size,
            sharedLayouts: this.sharedLayouts.size,
            pointerFollowers: this.pointerFollowers.size,
            viewportEntrances: this.viewportEntrances.size,
            preferenceListeners: this.preferenceListeners.size,
            drags: this.drags.size,
            targets: this.surfaces.size,
            values: this.values.size,
            interactions: [...this.interactions.values()].reduce((sum, entries) => sum + entries.size, 0),
            valueAnimations: this.valueTracks.size,
            valueTracks: [...this.valueTracks].map((e) => ({
                layer: e.layer,
                from: e.track.valueAt(0),
                initialVelocity: e.track.velocityAt(0),
                time: e.owner.time(at),
                duration: e.track.end,
            })),
            sizes: this.sizes.size,
            layouts: this.layouts.size,
            scrollSources: this.scrollSources.size,
            scheduler: {
                tasks: this.scheduler.size,
                pending: this.scheduler.pending,
                frames: this.scheduler.frames,
            },
            animations: this.animations.size,
            observers: this.observers.size,
            geometryObservers: [...this.surfaces.values()].reduce((sum, s) => sum + s.geometryObservers, 0),
            pendingFrame: this.pendingFrame !== undefined,
            ...(surface && {
                pose: poseAt(surface.snapshot(surface.state, at), surface.rest()),
                bindings: surface.state.bindings.size,
                execution: surface.path,
                effects: surface.target.getAnimations().length,
                keyframes: surface.frameCount,
                rebuilds: surface.rebuilds,
                tracks: [...surface.state.entries.values()].map((e) => ({
                    property: e.property,
                    layer: e.layer,
                    time: e.owner.time(at),
                    clockTime: e.owner.clock?.currentTime,
                    startTime: e.owner.clock?.startTime,
                    initialVelocity: e.track.velocityAt(0),
                    from: e.track.values[0],
                    position: e.track.valueAt(e.owner.time(at)),
                    velocity: e.owner.paused || e.owner.pending ? 0 : e.track.velocityAt(e.owner.time(at)),
                    duration: e.track.end,
                    paused: e.owner.paused,
                    pending: e.owner.pending,
                })),
            }),
        };
    }
    dispose() {
        for (const controller of [...this.listControllers.values()])
            controller.dispose();
        if (this.disposed)
            return;
        this.disposed = true;
        const errors = [];
        for (const resource of [
            ...this.behaviorControllers,
            ...this.rigControllers,
            ...this.scopes,
            ...[...this.interactions.values()].flatMap((entries) => [...entries.keys()]),
            ...[...this.drags.values()].map((drag) => drag.handle),
            ...this.stateControllers,
            ...this.itemAnimations,
            ...this.paths.values(),
            ...this.pointerFollowers,
            ...this.renderActivities,
            ...this.propertyResources,
            ...this.viewportEntrances,
            ...this.sharedLayouts.values(),
        ]) {
            try {
                resource.dispose();
            }
            catch (error) {
                errors.push(error);
            }
        }
        this.paths.clear();
        this.behaviorControllers.clear();
        this.rigControllers.clear();
        this.stateControllers.clear();
        this.itemAnimations.clear();
        this.scopes.clear();
        this.pointerFollowers.clear();
        this.renderActivities.clear();
        this.propertyResources.clear();
        this.viewportEntrances.clear();
        this.preferenceListeners.clear();
        this.preference.removeEventListener('change', this.preferenceChanged);
        this.document.removeEventListener('visibilitychange', this.visibility);
        for (const group of [...this.groups])
            group.stop();
        this.groups.clear();
        this.groupVisibility.clear();
        this.timers.dispose();
        for (const layout of this.layouts.values())
            layout.stop();
        for (const target of [...this.surfaces.keys()])
            this.release(target);
        for (const observer of this.observers.values())
            observer.disconnect();
        this.observers.clear();
        for (const value of [...this.values])
            value.dispose();
        this.scheduler.dispose();
        this.pendingFrame = undefined;
        this.presets.clear();
        this.diagnosticEvent('disposed');
        this.diagnostic?.end();
        if (errors.length)
            throw new AggregateError(errors, 'Web runtime cleanup failed.');
    }
}
export const createWebRuntime = (document, options, shared) => new WebRuntime(document, options, shared);
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=runtime.js.map