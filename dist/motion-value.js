import { valueHooks } from './value-hooks.js';
import { createNativeScrollSource, nativeScrollAvailable, } from './scroll-source.js';
import { scalarOperations, } from './core/scalar.js';
import { scalarProgram } from './core/scalar-program.js';
import { numericMap } from './core/numeric-map.js';
import { Application, isIOS, Color, ScrollView, } from '@nativescript/core';
import { isLiveEdge, isLivePaint, livePaintChanges, overlapsLivePaint, validateLivePaint, } from './live-paint.js';
import { toViews } from './animate.js';
import { colorMixer, isColorProperty, parseColor, validateColorTarget, } from './color.js';
import { onReducedMotion, reducedMotion, timeScale } from './config.js';
import { springPhysics } from './spring.js';
import { mixFor } from './mixer.js';
import { layerable } from './mixes.js';
import { liveComposition, liveSpringDriver, stillPhysics, syncLiveSprings, validateLivePaintRuntime, } from './live-spring-driver.js';
import { clampDecoration, isDecorationProperty } from './core/decoration.js';
import { decorations } from './extensions.js';
import { getDriver } from './driver/index.js';
import { setBase, stopBase, ViewAnimation } from './engine.js';
import { linear } from './easing.js';
import { isProperty, writeValue, } from './properties.js';
import { createTrack, instantTrack } from './track.js';
import { resolveTransition, springs, } from './transition.js';
import { playbackSource } from './playback.js';
import { TimedAnimation } from './timed-animation.js';
import { compositionSpan, valueTrack, sampledValueTrack, } from './value-track.js';
import { ValueObservers, } from './value-observers.js';
const bound = new WeakMap();
class Derived {
    source;
    read;
    color;
    mappings;
    disposedMapping = false;
    frozenMapping;
    releases = new Set();
    endings = new Set();
    get disposed() {
        return this.disposedMapping || (this.source?.disposed ?? false);
    }
    onDispose(callback) {
        this.endings.add(callback);
        return () => {
            this.endings.delete(callback);
        };
    }
    dispose() {
        this.finishDerived();
    }
    finishDerived() {
        if (this.disposedMapping)
            return;
        if (this.source)
            this.frozenMapping = this.read(this.root.raw());
        this.disposedMapping = true;
        for (const stop of this.releases)
            stop();
        this.releases.clear();
        for (const binding of [...this.root.bindings])
            if (binding.source === this)
                release(binding);
        for (const callback of [...this.endings])
            callback();
        this.endings.clear();
    }
    getVelocity() {
        if (this.color || this.disposed)
            return 0;
        let value = this.root.raw(), velocity = this.root.rawVelocity();
        for (const map of this.mappings) {
            const last = map.input.length - 1;
            if (map.clamp && value <= map.input[0]) {
                value = map.output[0];
                velocity = 0;
                continue;
            }
            if (map.clamp && value >= map.input[last]) {
                value = map.output[last];
                velocity = 0;
                continue;
            }
            let i = 0;
            while (i < last - 1 && value > map.input[i + 1])
                i++;
            const span = map.input[i + 1] - map.input[i], slope = span > 0 ? (map.output[i + 1] - map.output[i]) / span : 0;
            const fraction = span > 0 ? (value - map.input[i]) / span : value < map.input[i] ? 0 : 1;
            value = map.output[i] + (map.output[i + 1] - map.output[i]) * fraction;
            velocity *= slope;
        }
        return velocity;
    }
    constructor(source, read, color, mappings = []) {
        this.source = source;
        this.read = read;
        this.color = color;
        this.mappings = mappings;
        Object.assign(this, scalarOperations((op, operand, maximum) => {
            if (this.color || this.disposed)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scalar operations require a live numeric source.' : joltErrorCode("J57XUXJ"));
            if (operand !== undefined &&
                !(operand instanceof Derived) &&
                (typeof operand !== 'number' || !Number.isFinite(operand)))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a finite number or a Jolt numeric value.' : joltErrorCode("JTFJIIP"));
            return new GraphRoot(this, op, operand, maximum);
        }));
    }
    get depth() {
        return this.source ? this.source.depth + this.mappings.length : 0;
    }
    get root() {
        return this.source ?? this;
    }
    get() {
        const value = this.frozenMapping ?? this.read(this.root.raw());
        return this.color ? new Color(value) : value;
    }
    subscribe(listener, options) {
        if (this.disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The value is disposed.' : joltErrorCode("JTIQYBO"));
        const release = this.root.retainObservation();
        try {
            const stop = this.root.observers.subscribe(this.read, this.color, listener, options);
            const cleanup = () => {
                stop();
                release();
                this.releases.delete(cleanup);
            };
            this.releases.add(cleanup);
            return cleanup;
        }
        catch (error) {
            release();
            throw error;
        }
    }
    to(input, output, options) {
        if (this.color)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A color cannot be mapped again.' : joltErrorCode("JEIZXQG"));
        if (this.disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The value is disposed.' : joltErrorCode("JTIQYBO"));
        const map = mapping(input, output, options);
        const read = this.read;
        return new Derived(this.root, (value) => map.read(read(value)), map.color, [
            ...this.mappings,
            {
                input: [...map.input],
                output: [...map.numbers],
                clamp: map.color || options?.clamp !== false,
                ...(map.color ? { color: true } : {}),
            },
        ]);
    }
}
function retainAll(values, retain) {
    const releases = [];
    try {
        for (const value of values)
            releases.push(retain(value));
        return releases;
    }
    catch (error) {
        for (const release of releases.reverse())
            release();
        throw error;
    }
}
class Root extends Derived {
    observations = 0;
    observationListeners = new Set();
    get observed() {
        return this.observations > 0;
    }
    observationDemandChanged() {
        for (const callback of [...this.observationListeners])
            callback();
    }
    retainObservation() {
        if (this.disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The value is disposed.' : joltErrorCode("JTIQYBO"));
        this.observations++;
        let release;
        try {
            this.observationDemandChanged();
            release = this.retainConsumer();
        }
        catch (error) {
            this.observations--;
            this.observationDemandChanged();
            throw error;
        }
        let ended = false;
        return () => {
            if (ended)
                return;
            ended = true;
            release();
            this.observations--;
            this.observationDemandChanged();
        };
    }
    consumers = 0;
    demandListeners = new Set();
    get demanded() {
        return this.consumers > 0;
    }
    retainConsumer() {
        this.consumers++;
        try {
            this.demandChanged();
        }
        catch (error) {
            this.consumers--;
            this.demandChanged();
            throw error;
        }
        let ended = false;
        return () => {
            if (ended)
                return;
            ended = true;
            this.consumers--;
            this.demandChanged();
        };
    }
    demandChanged() {
        for (const listener of [...this.demandListeners])
            listener(this.demanded);
    }
    bindings = new Set();
    listeners = new Set();
    observers = new ValueObservers((time) => this.raw(time), () => this.running);
    rests = new Map();
    runs = new Map();
    presentation;
    presented = false;
    cancelPresentation;
    composer;
    composition;
    constructor(initial) {
        super(undefined, (value) => value, false);
        if (!Number.isFinite(initial))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `A motion value starts from a finite number, got ${initial}.` : joltErrorCode("JWKSBKH"));
        this.rests.set('', initial);
    }
    raw(time = getDriver().now()) {
        let result = 0;
        for (const key of new Set([...this.rests.keys(), ...this.runs.keys()]))
            result += this.part(key, time);
        return result;
    }
    rawVelocity() {
        return this.disposed
            ? 0
            : [...this.runs.keys()].reduce((sum, key) => sum + this.channelVelocity(key), 0);
    }
    snapshot() {
        const now = getDriver().now();
        let rest = 0;
        const parts = [];
        for (const [key, value] of this.rests)
            if (!this.runs.has(key))
                rest += value;
        for (const [key, run] of this.runs) {
            if (run.animation.paused)
                rest += this.part(key, now);
            else
                parts.push({
                    track: run.track,
                    base: run.base,
                    span: run.span,
                    elapsed: this.runTime(run, now),
                });
        }
        return { rest, parts };
    }
    dispose() {
        if (this.disposed)
            return;
        this.stop();
        for (const binding of [...this.bindings])
            release(binding);
        this.cancelPresentation?.();
        this.composer?.dispose();
        this.composer = undefined;
        this.observers.clear();
        super.dispose();
        for (const listener of [...this.listeners])
            listener();
        this.listeners.clear();
        this.demandListeners.clear();
    }
    /** Drag input owns only the base; bounds and snap points stay in base units. */
    base() {
        return this.part('');
    }
    part(key, time = getDriver().now()) {
        const run = this.runs.get(key);
        return run
            ? run.base + run.span * run.track.valueAt(this.runTime(run, time))
            : (this.rests.get(key) ?? 0);
    }
    runTime(run, time = getDriver().now()) {
        return run.clock?.time() ?? time - run.startedAt;
    }
    /** Internal development snapshot; reading it installs no observers. */
    inspect() {
        return {
            velocity: [...this.runs.keys()].reduce((sum, key) => sum + this.channelVelocity(key), 0),
            resources: this.bindings.size + this.listeners.size + this.observers.size + this.runs.size,
        };
    }
    channelVelocity(key) {
        const run = this.runs.get(key);
        if (!run || run.animation.paused)
            return 0;
        return run.span * run.track.velocityAt(this.runTime(run));
    }
    animate(target, transition = {}) {
        const options = typeof transition === 'string' ? springOf(transition) : transition;
        if (this.disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The value is disposed.' : joltErrorCode("JTIQYBO"));
        const key = options.layer === undefined ? '' : layerName(options.layer);
        const from = this.part(key);
        const frames = (typeof target === 'number' ? [null, target] : [...target]).map((frame) => (frame === null ? from : frame));
        if (frames.length < 2)
            frames.unshift(from);
        if (frames.some((frame) => typeof frame !== 'number' || !Number.isFinite(frame)))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid motion value keyframes: ${JSON.stringify(target)}.` : joltErrorCode("JQ1V3BS"));
        const resolved = resolveTransition(options, 'x', frames.length);
        const base = Math.min(...frames);
        const span = Math.max(...frames) - base;
        const velocity = this.channelVelocity(key);
        if (resolved.curve.type === 'gravity') {
            // Acceleration and velocity belong to the value's units, not normalized progress.
            const track = createTrack('x', frames, resolved, velocity);
            this.halt(key);
            return track.end === 0 ? this.settleAt(track.to, key) : this.start(track, 0, 1, key);
        }
        if (span === 0) {
            this.halt(key);
            return this.settleAt(frames.at(-1), key);
        }
        // Sampled in the value's own range so springs settle relative to the distance.
        const track = createTrack('opacity', frames.map((frame) => (frame - base) / span), resolved, velocity / span);
        this.halt(key);
        return track.end === 0
            ? this.settleAt(base + span * track.to, key)
            : this.start(track, base, span, key);
    }
    /** Plays a track sampled in the value's own units, such as a drag release. */
    playTrack(track) {
        this.halt('');
        return track.end === 0 ? this.settleAt(track.to, '') : this.start(track, 0, 1, '');
    }
    settleAt(value, key) {
        this.rests.set(key, value);
        this.sync();
        const animation = new TimedAnimation(0, 0, () => { }, () => { });
        animation.start();
        return animation;
    }
    start(track, base, span, key) {
        const driver = getDriver();
        const animation = new TimedAnimation(track.end, track.arrival, () => this.sync(), (completed) => {
            if (this.runs.get(key)?.animation !== animation)
                return;
            const held = base + span * track.valueAt(animation.time);
            this.runs.delete(key);
            if (!completed && key !== '')
                this.rests.delete(key);
            else
                this.rests.set(key, completed ? base + span * track.to : held);
            this.sync();
        });
        const run = {
            track,
            base,
            span,
            scaled: track.values.map((value) => base + span * value),
            animation,
            startedAt: driver.now(),
            clock: { time: () => animation.time },
        };
        this.runs.set(key, run);
        try {
            this.sync();
            animation.start();
        }
        catch (error) {
            animation.stop();
            throw error;
        }
        return animation;
    }
    set(value) {
        if (this.disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The value is disposed.' : joltErrorCode("JTIQYBO"));
        if (!Number.isFinite(value))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `A motion value takes a finite number, got ${value}.` : joltErrorCode("JYXYJKY"));
        for (const key of [...this.runs.keys()])
            this.halt(key);
        this.rests.clear();
        this.rests.set('', value);
        this.sync();
    }
    setBase(value) {
        if (!Number.isFinite(value))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A motion value takes a finite number.' : joltErrorCode("J3VJJZU"));
        this.halt('');
        this.rests.set('', value);
        this.sync();
    }
    stopBase() {
        this.stopChannel('');
    }
    stop(layer) {
        if (layer !== undefined)
            return this.stopChannel(layerName(layer));
        if (!this.runs.size && this.rests.size === 1)
            return;
        const value = this.raw();
        for (const key of [...this.runs.keys()])
            this.halt(key);
        this.rests.clear();
        this.rests.set('', value);
        this.sync();
    }
    stopChannel(key) {
        if (!this.runs.has(key) && (key === '' || !this.rests.has(key)))
            return;
        const held = this.part(key);
        this.halt(key);
        if (key === '')
            this.rests.set(key, held);
        else
            this.rests.delete(key);
        this.sync();
    }
    sync() {
        this.cancelPresentation?.();
        this.cancelPresentation = undefined;
        this.presentation = undefined;
        this.presented = false;
        const now = getDriver().now();
        const runs = [...this.runs.values()].filter((run) => !run.animation.paused);
        const span = runs.length > 1
            ? compositionSpan(runs.map((run) => ({ track: run.track, elapsed: this.runTime(run, now) })))
            : undefined;
        this.composition = span?.windowed && liveComposition() ? this.inputs(now) : undefined;
        if (this.composition)
            this.composer?.inputs(this.composition.rest, this.composition.inputs);
        else {
            this.settle();
            this.present();
        }
        this.changed();
    }
    /** Every run as a native input on its own clock; rests and paused runs stand still. */
    inputs(now) {
        let rest = 0;
        for (const [key, value] of this.rests)
            if (!this.runs.has(key))
                rest += value;
        const inputs = [];
        for (const run of this.runs.values()) {
            const elapsed = this.runTime(run, now);
            const { track } = run;
            inputs.push({
                value: run.base + run.span * track.valueAt(elapsed),
                running: !run.animation.paused,
                elapsed,
                duration: track.duration,
                delay: track.delay,
                repeat: Number.isFinite(track.repeat) ? track.repeat : -1,
                reverse: track.reverse,
                to: run.base + run.span * track.to,
                times: track.times,
                values: run.scaled,
            });
        }
        return { rest, inputs };
    }
    /** The native composer a binding joins while this value would otherwise roll windows. */
    composerNode() {
        const composition = this.composition;
        if (!composition)
            return undefined;
        if (!this.composer) {
            const live = liveComposition();
            if (!live)
                return undefined;
            this.composer = live.create(this.raw(), stillPhysics, true);
            this.composer.inputs(composition.rest, composition.inputs);
        }
        return this.composer;
    }
    /** Drops the composer once no binding needs it or the composition stops rolling. */
    settle() {
        if (this.composition && this.bindings.size)
            return;
        this.composer?.dispose();
        this.composer = undefined;
    }
    /** Sampled at once for tracks, on demand while bindings sit on the composer. */
    present() {
        if (this.presented)
            return this.presentation;
        this.presented = true;
        const now = getDriver().now();
        let rest = 0;
        for (const [key, value] of this.rests)
            if (!this.runs.has(key))
                rest += value;
        const runs = [...this.runs.values()].filter((run) => !run.animation.paused);
        for (const [key, run] of this.runs)
            if (run.animation.paused)
                rest += this.part(key, now);
        if (!runs.length)
            this.presentation = undefined;
        else if (runs.length === 1) {
            const run = runs[0];
            this.presentation = { ...run, base: run.base + rest };
        }
        else {
            const { track, windowed } = valueTrack(runs.map((run) => ({
                track: run.track,
                base: run.base,
                span: run.span,
                elapsed: this.runTime(run, now),
            })), rest);
            const driver = getDriver();
            const clock = driver.clock?.(track.end);
            this.presentation = { track, base: 0, span: 1, startedAt: now, clock };
            const cancelWindow = windowed
                ? driver.after(track.end, () => this.sync())
                : undefined;
            this.cancelPresentation = () => {
                cancelWindow?.();
                clock?.cancel();
            };
        }
        return this.presentation;
    }
    changed() {
        for (const binding of this.bindings)
            binding.sync();
        for (const listener of [...this.listeners])
            listener();
        this.observers.changed(this.running);
    }
    /** The plan that plays this value's run, mapped, on one bound property. */
    plan(binding) {
        const run = this.present();
        const { property, read } = binding;
        const write = (value) => isDecorationProperty(property)
            ? clampDecoration(property, read(value))
            : read(value);
        if (!run) {
            const value = write(this.raw());
            return {
                property,
                keyframes: [],
                transition: still,
                track: () => instantTrack(property, value),
            };
        }
        const { track, base, span } = run;
        const at = (progress) => write(base + span * progress);
        const transition = {
            curve: {
                type: 'tween',
                duration: track.duration,
                ease: [linear],
                times: undefined,
            },
            delay: track.delay,
            repeat: track.repeat,
            reverse: track.reverse,
        };
        const mapped = () => {
            if (reducedMotion() && property !== 'opacity' && !isColorProperty(property))
                return instantTrack(property, at(track.to));
            return {
                property,
                delay: track.delay,
                duration: track.duration,
                repeat: track.repeat,
                reverse: track.reverse,
                times: track.times,
                values: track.values.map(at),
                to: at(track.to),
                end: track.end,
                arrival: track.arrival,
                valueAt: (elapsed) => at(track.valueAt(elapsed)),
                velocityAt: isColorProperty(property)
                    ? () => 0
                    : (elapsed) => (at(track.valueAt(elapsed + 0.5)) - at(track.valueAt(elapsed - 0.5))) *
                        1000,
            };
        };
        return { property, keyframes: [], transition, track: mapped };
    }
    /** Capture the current native presentation clock, even if a later command replaces it. */
    captureTime() {
        const run = this.present();
        return run ? () => this.runTime(run) : () => 0;
    }
    elapsed() {
        const run = this.present();
        return run ? this.runTime(run) : 0;
    }
    get paused() {
        return this.runs.size > 0 && !this.running;
    }
    get running() {
        return [...this.runs.values()].some((run) => !run.animation.paused);
    }
    halt(key) {
        const run = this.runs.get(key);
        if (!run)
            return;
        this.runs.delete(key);
        run.animation.stop();
    }
}
class SpringRoot extends Root {
    input;
    observerSource;
    observationDemandChanged() {
        if (this.observed && !this.observerSource)
            this.observerSource = this.input.root.retainObservation();
        else if (!this.observed) {
            this.observerSource?.();
            this.observerSource = undefined;
        }
        super.observationDemandChanged();
    }
    releaseDemand;
    externalActive = false;
    demandChanged() {
        const active = this.demanded && !this.ended && !this.held && !this.background;
        if (active && !this.releaseDemand) {
            // A source status callback may synchronously suspend or dispose this follower.
            this.releaseDemand = () => { };
            let release;
            try {
                release = this.input.root.retainConsumer();
            }
            catch (error) {
                this.releaseDemand = undefined;
                throw error;
            }
            this.releaseDemand = release;
            if (!this.demanded || this.ended || this.held || this.background) {
                this.releaseDemand = undefined;
                release();
            }
        }
        else if (!active && this.releaseDemand) {
            const release = this.releaseDemand;
            this.releaseDemand = undefined;
            release();
        }
        super.demandChanged();
    }
    node;
    releaseSource = () => { };
    releaseReduced = () => { };
    ended = false;
    held = false;
    background = false;
    instant;
    suspend = () => {
        this.background = true;
        this.updatePause();
    };
    resume = () => {
        this.background = false;
        this.updatePause();
    };
    constructor(input, options) {
        const source = input;
        const initial = options.initial ?? source.get();
        const instant = options.duration === 0;
        const params = springPhysics(instant ? { ...options, duration: undefined } : options);
        const speed = timeScale();
        const physics = {
            stiffness: params.stiffness * speed * speed,
            damping: params.damping * speed,
            mass: params.mass,
            restDelta: options.restDelta ?? 0.001,
            restSpeed: options.restSpeed ?? 0.01,
        };
        for (const [key, value] of Object.entries(physics))
            if (!Number.isFinite(value) || (key === 'damping' ? value < 0 : value <= 0))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? `Invalid springValue ${key}: ${value}.` : joltErrorCode("JWSBFOE"));
        if (options.duration !== undefined &&
            (!Number.isFinite(options.duration) || options.duration < 0))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'springValue duration must be finite and nonnegative.' : joltErrorCode("J3Y1GW9"));
        if (options.bounce !== undefined && !Number.isFinite(options.bounce))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'springValue bounce must be finite.' : joltErrorCode("JT7AYLA"));
        super(initial);
        this.input = input;
        this.instant = instant;
        const root = source.root;
        const graphLease = root instanceof GraphRoot && root.live ? root.nativeLease() : undefined;
        this.node = liveSpringDriver().create(initial, physics, instant || reducedMotion());
        try {
            let update;
            if (root instanceof SpringRoot || graphLease) {
                if (root.disposed)
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Cannot follow a disposed spring value.' : joltErrorCode("JKFIU3L"));
                this.node.follow(graphLease?.node ?? root.node, source.mappings);
                update = () => this.notify();
            }
            else {
                const playback = valuePlayback(source);
                update = () => {
                    if (!root.running) {
                        this.node.update({
                            value: source.get(),
                            running: false,
                            elapsed: 0,
                            duration: 0,
                            delay: 0,
                            repeat: 0,
                            reverse: false,
                            to: 0,
                            times: [],
                            values: [],
                        });
                        this.notify();
                        return;
                    }
                    const { track, elapsed, running, value } = playback.snapshot();
                    this.node.update({
                        value,
                        elapsed,
                        running,
                        duration: track.duration,
                        delay: track.delay,
                        repeat: Number.isFinite(track.repeat) ? track.repeat : -1,
                        reverse: track.reverse,
                        to: track.to,
                        times: track.times,
                        values: track.values,
                    });
                    this.notify();
                };
            }
            root.listeners.add(update);
            this.releaseSource = () => {
                root.listeners.delete(update);
                graphLease?.release();
            };
            this.releaseReduced = onReducedMotion((reduced) => {
                this.node.reduced(instant || reduced);
                this.notify();
            });
            Application.on(Application.suspendEvent, this.suspend);
            Application.on(Application.resumeEvent, this.resume);
            update();
        }
        catch (error) {
            this.dispose();
            throw error;
        }
    }
    raw() {
        return this.node?.position() ?? super.raw();
    }
    get running() {
        return (!this.ended &&
            !this.held &&
            !this.background &&
            (this.externalActive || (this.node?.moving() ?? false)));
    }
    get moving() {
        return this.running;
    }
    get disposed() {
        return this.ended;
    }
    get paused() {
        return this.held;
    }
    pause() {
        if (!this.ended) {
            this.held = true;
            this.updatePause();
        }
    }
    play() {
        if (!this.ended) {
            this.held = false;
            this.updatePause();
        }
    }
    stop() {
        if (this.ended)
            return;
        this.held = true;
        this.node.paused(true);
        this.node.rest?.();
        this.demandChanged();
        this.notify();
    }
    jump() {
        if (this.ended)
            return;
        const frozen = this.held || this.background;
        if (frozen)
            this.node.paused(false);
        this.node.reduced(true);
        this.node.reduced(this.instant || reducedMotion());
        if (frozen)
            this.node.paused(true);
        this.notify();
    }
    updatePause() {
        this.node.paused(this.held || this.background);
        this.demandChanged();
        this.notify();
    }
    getVelocity() {
        return this.rawVelocity();
    }
    rawVelocity() {
        return this.ended || this.held || this.background ? 0 : this.node.velocity();
    }
    plan() {
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A live spring cannot be sampled as a fixed track. Bind it to transforms or opacity.' : joltErrorCode("JH45HV5"));
    }
    notify() {
        this.observers.changed(this.running);
        for (const listener of [...this.listeners])
            listener();
    }
    dispose() {
        if (this.ended)
            return;
        this.ended = true;
        this.demandChanged();
        this.releaseSource();
        this.observerSource?.();
        this.observerSource = undefined;
        this.releaseReduced();
        Application.off(Application.suspendEvent, this.suspend);
        Application.off(Application.resumeEvent, this.resume);
        for (const binding of [...this.bindings])
            release(binding);
        this.node.dispose();
        this.observers.clear();
        this.finishDerived();
        for (const listener of [...this.listeners])
            listener();
        this.listeners.clear();
    }
}
/** Follow changing targets without rebuilding sampled animation tracks. Dispose with the owning scope. */
export function springValue(source, options = {}) {
    if (!(source instanceof Derived) || source.color)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'springValue() needs a numeric Jolt motion value.' : joltErrorCode("JK95TJ1"));
    if (!options || typeof options !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'springValue() options must be an object.' : joltErrorCode("JT9Q0Z6"));
    return new SpringRoot(source, options);
}
/** Internal boundary notification for values driven directly by native input. */
export function liveValueInput(value) {
    if (!(value instanceof Derived) || !(value.root instanceof SpringRoot))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Native input requires a live value.' : joltErrorCode("JRKURQQ"));
    const root = value.root;
    return {
        node: root.node,
        retain: () => root.retainConsumer(),
        changed: () => root.notify(),
        active(value) {
            root.externalActive = value;
            root.notify();
        },
        demand(listener) {
            root.demandListeners.add(listener);
            listener(root.demanded);
            return () => {
                root.demandListeners.delete(listener);
            };
        },
    };
}
/** Compile finite sources once; live sources stay in the native evaluator's ordered frame batch. */
class GraphRoot extends Root {
    left;
    operation;
    right;
    maximum;
    level;
    sources;
    program;
    live;
    evaluate;
    stops = [];
    demandStops = [];
    observerStops = [];
    graphNode;
    bridges = [];
    leases = 0;
    cached;
    last;
    suspendGraph = () => this.graphNode?.paused(true);
    resumeGraph = () => this.graphNode?.paused(false);
    constructor(left, operation, right, maximum) {
        const sources = [...new Set([left, ...(right instanceof Derived ? [right] : [])])];
        if (sources.some((source) => source.color || source.disposed || source.depth >= 32))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scalar operations need live numeric sources within 32 levels.' : joltErrorCode("JMPYO79"));
        const graph = compileGraph(left, operation, right, maximum);
        const evaluate = scalarProgram(graph.program, graph.sources.length);
        const initial = evaluate(graph.sources.map((root) => ({ value: root.raw(), velocity: root.rawVelocity() })));
        super(initial.value);
        this.left = left;
        this.operation = operation;
        this.right = right;
        this.maximum = maximum;
        this.last = initial;
        this.sources = graph.sources;
        this.program = graph.program;
        this.evaluate = evaluate;
        this.level = Math.max(...sources.map((source) => source.depth)) + 1;
        this.live = this.sources.some((root) => root instanceof SpringRoot);
        const update = () => {
            if (this.disposed)
                return;
            if (sources.some((source) => source.disposed) ||
                this.sources.some((root) => root.disposed)) {
                this.dispose();
                return;
            }
            this.cached = undefined;
            for (const { root, node } of this.bridges) {
                const snapshot = root.inputs(getDriver().now());
                node.inputs(snapshot.rest, snapshot.inputs);
            }
            this.changed();
        };
        for (const root of this.sources) {
            root.listeners.add(update);
            this.stops.push(() => root.listeners.delete(update));
        }
        for (const source of sources)
            this.stops.push(source.onDispose(() => this.dispose()));
        Application.on(Application.suspendEvent, this.suspendGraph);
        Application.on(Application.resumeEvent, this.resumeGraph);
    }
    get depth() {
        return this.level ?? 0;
    }
    raw() {
        if (this.disposed)
            return this.last.value;
        return this.evaluate(this.sources.map((root) => ({ value: root.raw(), velocity: root.rawVelocity() }))).value;
    }
    rawVelocity() {
        return this.disposed
            ? 0
            : this.evaluate(this.sources.map((root) => ({
                value: root.raw(),
                velocity: root.rawVelocity(),
            }))).velocity;
    }
    get running() {
        return !this.disposed && this.sources.some((root) => root.running);
    }
    demandChanged() {
        const active = !this.disposed && (this.demanded || this.leases > 0);
        if (active && !this.demandStops.length)
            this.demandStops = retainAll(this.sources, (root) => root.retainConsumer());
        else if (!active) {
            for (const stop of this.demandStops)
                stop();
            this.demandStops = [];
        }
        super.demandChanged();
    }
    observationDemandChanged() {
        if (this.observed && !this.observerStops.length)
            this.observerStops = retainAll(this.sources, (root) => root.retainObservation());
        else if (!this.observed) {
            for (const stop of this.observerStops)
                stop();
            this.observerStops = [];
        }
        super.observationDemandChanged();
    }
    timeline() {
        return this.sources.map((root) => root.snapshot());
    }
    composerNode() {
        const snapshots = this.timeline();
        if (!this.live &&
            !compositionSpan(snapshots.flatMap((snapshot) => snapshot.parts))?.windowed)
            return undefined;
        return this.ensureNode();
    }
    nativeLease() {
        const node = this.ensureNode();
        this.leases++;
        try {
            this.demandChanged();
        }
        catch (error) {
            this.leases--;
            this.demandChanged();
            this.settle();
            throw error;
        }
        let released = false;
        return {
            node,
            release: () => {
                if (released)
                    return;
                released = true;
                this.leases--;
                this.demandChanged();
                this.settle();
            },
        };
    }
    ensureNode() {
        if (this.graphNode)
            return this.graphNode;
        const driver = liveSpringDriver();
        try {
            const inputs = this.sources.map((root) => {
                if (root instanceof SpringRoot)
                    return root.node;
                const node = driver.create(root.raw(), stillPhysics, true);
                this.bridges.push({ root, node });
                const snapshot = root.inputs(getDriver().now());
                node.inputs(snapshot.rest, snapshot.inputs);
                return node;
            });
            const node = driver.create(this.raw(), stillPhysics, true);
            this.graphNode = node;
            if (!node.compute)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Combined live values need rebuilt Jolt native classes.' : joltErrorCode("J4RWOMF"));
            node.compute(inputs, this.program);
            return node;
        }
        catch (error) {
            this.clearNode();
            throw error;
        }
    }
    clearNode() {
        this.graphNode?.dispose();
        this.graphNode = undefined;
        for (const { node } of this.bridges)
            node.dispose();
        this.bridges = [];
    }
    settle() {
        if (!this.demanded && !this.leases)
            this.clearNode();
    }
    presentationTrack() {
        if (this.cached)
            return this.cached;
        const snapshots = this.timeline();
        const at = (time) => this.evaluate(snapshots.map((snapshot) => ({
            value: snapshot.parts.reduce((sum, part) => sum + part.base + part.span * part.track.valueAt(part.elapsed + time), snapshot.rest),
            velocity: snapshot.parts.reduce((sum, part) => sum + part.span * part.track.velocityAt(part.elapsed + time), 0),
        }))).value;
        const { track } = sampledValueTrack(snapshots.flatMap((snapshot) => snapshot.parts), at);
        return (this.cached = { track, started: getDriver().now() });
    }
    plan(binding) {
        const source = this.presentationTrack().track;
        const at = (value) => isDecorationProperty(binding.property)
            ? clampDecoration(binding.property, binding.read(value))
            : binding.read(value);
        return {
            property: binding.property,
            keyframes: [],
            transition: still,
            track: () => {
                if (reducedMotion() &&
                    binding.property !== 'opacity' &&
                    !isColorProperty(binding.property))
                    return instantTrack(binding.property, at(source.to));
                return {
                    ...source,
                    property: binding.property,
                    values: source.values.map(at),
                    to: at(source.to),
                    valueAt: (time) => at(source.valueAt(time)),
                    velocityAt: (time) => (at(source.valueAt(time + 0.5)) - at(source.valueAt(time - 0.5))) * 1000,
                };
            },
        };
    }
    elapsed() {
        return getDriver().now() - this.presentationTrack().started;
    }
    captureTime() {
        const start = this.presentationTrack().started;
        return () => getDriver().now() - start;
    }
    dispose() {
        if (this.disposed)
            return;
        this.last = { value: this.raw(), velocity: 0 };
        for (const stop of this.stops)
            stop();
        this.stops = [];
        for (const stop of this.observerStops)
            stop();
        this.observerStops = [];
        for (const stop of this.demandStops)
            stop();
        this.demandStops = [];
        Application.off(Application.suspendEvent, this.suspendGraph);
        Application.off(Application.resumeEvent, this.resumeGraph);
        super.dispose();
        this.clearNode();
    }
}
function compileGraph(left, operation, right, maximum) {
    const sources = [], program = [];
    const known = new Map();
    const append = (node) => {
        program.push(node);
        return program.length - 1;
    };
    const walk = (value) => {
        if (typeof value === 'number')
            return append({ op: 'constant', value });
        const cached = known.get(value);
        if (cached !== undefined)
            return cached;
        const root = value.root;
        let index;
        if (root instanceof GraphRoot) {
            const a = walk(root.left), b = root.right === undefined ? undefined : walk(root.right);
            index = append({ op: root.operation, a, b, maximum: root.maximum });
        }
        else {
            let input = sources.indexOf(root);
            if (input < 0) {
                input = sources.length;
                sources.push(root);
            }
            index = append({ op: 'input', a: input });
        }
        for (const map of value.mappings)
            index = append({
                op: 'map',
                a: index,
                input: map.input,
                output: map.output,
                clamp: map.clamp,
            });
        known.set(value, index);
        return index;
    };
    const a = walk(left), b = right === undefined ? undefined : walk(right);
    append({ op: operation, a, b, maximum });
    return { sources, program };
}
function layerName(name) {
    if (typeof name !== 'string' || !name.length)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A layer is named by a nonempty string.' : joltErrorCode("J0KR9JP"));
    return name;
}
const still = {
    curve: { type: 'tween', duration: 0, ease: [linear], times: undefined },
    delay: 0,
    repeat: 0,
    reverse: false,
};
/**
 * A number that animates natively and drives the view properties bound to it.
 *
 * ```ts
 * const progress = motionValue(0)
 * bind(sheet, { y: progress.to([0, 1], [600, 0]) })
 * animate(progress, 1, 'snappy')
 * ```
 */
export function motionValue(initial = 0) {
    return new Root(initial);
}
export function isMotionValue(target) {
    return (target instanceof Root &&
        !(target instanceof SpringRoot) &&
        !(target instanceof GraphRoot));
}
export function asRoot(value) {
    return value;
}
/**
 * Lets motion values drive a view's properties. The view takes their current values
 * at once and follows every change on the same native clock. Returns a cleanup function.
 *
 * ```ts
 * const release = bind(backdrop, { opacity: progress.to([0, 1], [0, 0.4]) })
 * ```
 */
export function bind(target, bindings) {
    if (!bindings || typeof bindings !== 'object' || Array.isArray(bindings))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'bind() takes an object of motion values.' : joltErrorCode("J4OEMM6"));
    const views = toViews(target);
    const entries = [];
    for (const [key, source] of Object.entries(bindings)) {
        if (source === undefined)
            continue;
        if (source instanceof Derived && source.disposed)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The value is disposed.' : joltErrorCode("JTIQYBO"));
        if (!(source instanceof Derived))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `"${key}" needs a motion value, got ${String(source)}.` : joltErrorCode("J1I512K"));
        const properties = key === 'scale'
            ? ['scaleX', 'scaleY']
            : isProperty(key)
                ? [key]
                : isLiveEdge(key) && source.root instanceof SpringRoot
                    ? [key]
                    : [];
        if (!properties.length)
            throw new Error(process.env.NODE_ENV !== 'production' ? `Can't bind "${key}".` : joltErrorCode("J7VDS6J"));
        for (const property of properties) {
            if (source.root instanceof SpringRoot) {
                if (source.root.disposed)
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Cannot bind a disposed spring value.' : joltErrorCode("JV81DLF"));
                if (isDecorationProperty(property) && !isLivePaint(property))
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Live springs support transforms, opacity, colors, border widths and corner radii.' : joltErrorCode("JS3QYBC"));
            }
            if (isColorProperty(property) !== source.color)
                throw new TypeError(source.color
                    ? `"${key}" takes numbers; map the value to numbers.`
                    : `"${key}" is a color; map the value to colors with to(input, colors).`);
            entries.push([property, source]);
        }
    }
    for (const [property] of entries)
        if (entries.some(([other]) => overlapsLivePaint(property, other)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Bind either a uniform border width/radius or its individual edges in one call.' : joltErrorCode("JUD15RE"));
    for (const view of views)
        for (const [property, source] of entries) {
            if (source.root instanceof SpringRoot) {
                validateLivePaint(view, property);
                validateLivePaintRuntime(view, property);
            }
            else if (isColorProperty(property))
                validateColorTarget(view, property);
            else if (isDecorationProperty(property))
                decorations(property).validateTarget(view, property);
        }
    const made = [];
    try {
        for (const view of views)
            for (const [property, source] of entries)
                made.push(attach(view, property, source));
    }
    catch (error) {
        for (const cleanup of made.reverse())
            cleanup();
        throw error;
    }
    return () => made.forEach((release) => release());
}
function attach(view, property, source) {
    for (const [other, binding] of bound.get(view) ?? [])
        if (overlapsLivePaint(property, other))
            release(binding);
    const existing = bound.get(view)?.get(property);
    if (existing)
        release(existing);
    const root = source.root;
    if (root instanceof SpringRoot)
        return attachSpring(view, property, source, root);
    let native, composer;
    let releaseMix;
    let releaseDemand;
    const detach = () => {
        if (!native)
            return;
        native.cancel();
        releaseMix?.();
        releaseMix = undefined;
        native = composer = undefined;
        releaseDemand?.();
        releaseDemand = undefined;
        root.settle();
        syncLiveSprings(view);
    };
    const binding = {
        view,
        property: property,
        root,
        source,
        read: source.read,
        sync() {
            if (!view.isLoaded || !view.nativeViewProtected)
                return;
            const node = root instanceof GraphRoot || (layerable(property) && !source.color)
                ? root.composerNode()
                : undefined;
            if (node) {
                if (composer === node)
                    return;
                detach();
                binding.animation?.stop();
                binding.animation = undefined;
                stopBase(view, [property]);
                const handle = node.bind(view, property, source.mappings);
                native = handle;
                composer = node;
                releaseDemand = root.retainConsumer();
                releaseMix = mixFor(view, property).attachLive({
                    read: () => handle.value(),
                    layers: (layers) => handle.layers(layers),
                });
                syncLiveSprings(view);
                return;
            }
            detach();
            if (!root.running) {
                // A value at rest writes straight through, so scroll offsets cost one write per event.
                binding.animation?.stop();
                binding.animation = undefined;
                stopBase(view, [property]);
                const value = source.read(root.raw());
                setBase(view, property, isDecorationProperty(property) ? clampDecoration(property, value) : value);
                if (isColorProperty(property) || isDecorationProperty(property))
                    getDriver().sync?.(view);
                return;
            }
            const animation = new ViewAnimation(view, [root.plan(binding)]);
            // Native keyframe setup can take time, especially for a composite track on Android.
            // Catch up after construction so each binding joins the source's current phase.
            const elapsed = root.elapsed();
            if (root.paused)
                animation.pause();
            if ((elapsed > 1 || root.paused) && animation.duration > 0)
                animation.seekTime(elapsed);
            binding.animation = animation;
        },
        cleanup() {
            view.off('unloaded', detach);
            detach();
        },
    };
    let properties = bound.get(view);
    if (!properties)
        bound.set(view, (properties = new Map()));
    properties.set(property, binding);
    root.bindings.add(binding);
    view.on('loaded', binding.sync);
    view.on('unloaded', detach);
    try {
        binding.sync();
    }
    catch (error) {
        release(binding);
        throw error;
    }
    return () => {
        if (root.bindings.has(binding)) {
            release(binding);
            binding.animation?.stop();
        }
    };
}
function attachSpring(view, property, source, root) {
    let native;
    let releaseMix;
    let releaseDemand;
    let releaseStyles;
    const paint = isLivePaint(property);
    let externalWrite = false;
    let writingPaint = false;
    const detach = () => {
        if (!native)
            return;
        const handle = native;
        const value = handle.value();
        native = undefined;
        handle.cancel();
        releaseMix?.();
        releaseMix = undefined;
        if (paint && !externalWrite) {
            writingPaint = true;
            try {
                if (isLiveEdge(property))
                    view[property] = Math.max(0, value);
                else
                    writeValue(view, property, value);
            }
            finally {
                writingPaint = false;
            }
        }
        releaseDemand?.();
        releaseDemand = undefined;
        syncLiveSprings(view);
    };
    const binding = {
        view,
        property: property,
        root,
        source,
        read: source.read,
        sync() {
            if (!view.isLoaded || !view.nativeViewProtected || root.disposed)
                return;
            detach();
            validateLivePaint(view, property);
            stopBase(view, [property]);
            native = root.node.bind(view, property, source.mappings);
            const handle = native;
            const retained = root.retainConsumer();
            if (native !== handle || root.disposed) {
                retained();
                return;
            }
            releaseDemand = retained;
            if (!paint)
                releaseMix = mixFor(view, property).attachLive({
                    read: () => handle.value(),
                    layers: (layers) => handle.layers(layers),
                });
            syncLiveSprings(view);
        },
        cleanup() {
            view.off('unloaded', detach);
            releaseStyles?.();
            detach();
        },
    };
    let properties = bound.get(view);
    if (!properties)
        bound.set(view, (properties = new Map()));
    properties.set(property, binding);
    root.bindings.add(binding);
    view.on('loaded', binding.sync);
    view.on('unloaded', detach);
    if (paint) {
        const names = livePaintChanges(property).map((name) => `${name}Change`);
        // Core style setters own their property. Remove only this live binding before
        // the new model is applied; old cleanup must not overwrite a newer style.
        const external = () => {
            if (writingPaint || !root.bindings.has(binding))
                return;
            externalWrite = true;
            try {
                release(binding);
            }
            finally {
                externalWrite = false;
            }
        };
        for (const name of names)
            view.style.on(name, external);
        let refreshQueued = false;
        const refresh = () => {
            if (refreshQueued)
                return;
            refreshQueued = true;
            void Promise.resolve().then(() => {
                refreshQueued = false;
                if (!root.bindings.has(binding))
                    return;
                try {
                    validateLivePaint(view, property);
                    syncLiveSprings(view);
                }
                catch {
                    external();
                }
            });
        };
        // Core can rebuild a drawable/layer for another paint channel. Reapply the
        // retained native state after that model write instead of cancelling it.
        view.style.on('backgroundInternalChange', refresh);
        view.on('layoutChanged', refresh);
        if (property === 'color') {
            view.on('textChange', refresh);
            view.on('formattedTextChange', refresh);
        }
        releaseStyles = () => {
            for (const name of names)
                view.style.off(name, external);
            view.off('layoutChanged', refresh);
            view.style.off('backgroundInternalChange', refresh);
            view.off('textChange', refresh);
            view.off('formattedTextChange', refresh);
        };
    }
    try {
        binding.sync();
    }
    catch (error) {
        release(binding);
        throw error;
    }
    return () => {
        if (root.bindings.has(binding))
            release(binding);
    };
}
/** A read-only value on an existing finite animation's clock. No second animation or timer. */
export function playbackProgress(animation) {
    const source = playbackSource(animation);
    if (!Number.isFinite(source.read().duration))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Progress requires a finite animation.' : joltErrorCode("JX519IW"));
    const root = new PlaybackValue(source);
    return new Derived(root, (value) => value, false);
}
class PlaybackValue extends Root {
    playback;
    constructor(playback) {
        super(0);
        this.playback = playback;
        const source = playback;
        const off = source.subscribe(() => {
            this.changed();
            if (source.read().settled)
                off();
        });
        if (source.read().settled)
            off();
        this.observers.changed(this.running);
    }
    raw() {
        const state = this.playback.read();
        return (state.position ??
            (state.completed
                ? 1
                : state.duration > 0
                    ? Math.max(0, Math.min(1, state.time / state.duration))
                    : 0));
    }
    get running() {
        const state = this.playback.read();
        return state.ready && !state.settled && !state.paused && state.duration > 0;
    }
    get paused() {
        return this.playback.read().paused;
    }
    captureTime() {
        return () => this.playback.read().time;
    }
    elapsed() {
        return this.playback.read().time;
    }
    plan(binding) {
        const state = this.playback.read();
        if (!state.ready || state.settled || state.duration === 0)
            return {
                property: binding.property,
                keyframes: [],
                transition: still,
                track: () => instantTrack(binding.property, binding.read(this.raw())),
            };
        // Bypass timeScale: the source duration is already in platform playback milliseconds.
        const duration = state.duration;
        const at = (ms) => binding.read(Math.max(0, Math.min(1, ms / duration)));
        const track = {
            property: binding.property,
            delay: 0,
            duration,
            repeat: 0,
            reverse: false,
            times: [0, 1],
            values: [at(0), at(duration)],
            to: at(duration),
            end: duration,
            arrival: duration,
            valueAt: at,
            velocityAt: (ms) => (at(ms + 0.5) - at(ms - 0.5)) * 1000,
        };
        // Piecewise/color derivations need intermediate samples, not only the two endpoints.
        const steps = Math.max(1, Math.min(6000, Math.ceil((duration * 60) / 1000)));
        const times = Array.from({ length: steps + 1 }, (_, i) => i / steps);
        return {
            property: binding.property,
            keyframes: [],
            transition: still,
            track: () => reducedMotion() &&
                binding.property !== 'opacity' &&
                !isColorProperty(binding.property)
                ? instantTrack(binding.property, at(duration))
                : { ...track, times, values: times.map((time) => at(time * duration)) },
        };
    }
}
/** Internal compound-binding bridge. One raw snapshot per root keeps sibling mappings coherent. */
export function valueSource(source, color) {
    if (!(source instanceof Derived) || source.color !== color)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Gradient component needs a ${color ? 'color' : 'numeric'} Jolt value.` : joltErrorCode("JNVOBW6"));
    const { root, read } = source;
    return {
        identity: root,
        read,
        snapshot() {
            return {
                track: root.plan({ property: 'opacity', read: (value) => value })
                    .track(),
                elapsed: root.elapsed(),
                time: root.captureTime(),
                running: root.running,
                value: root.raw(),
            };
        },
        subscribe(listener) {
            root.listeners.add(listener);
            return () => {
                root.listeners.delete(listener);
            };
        },
    };
}
/** Treat values as opaque identities in declarative option comparisons. */
export function isDerived(value) {
    return value instanceof Derived;
}
/** Internal native-adapter bridge. Mappings are sampled at boundaries, never per frame. */
export function valuePlayback(source) {
    if (!(source instanceof Derived) || source.color)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A native binding needs a numeric Jolt value.' : joltErrorCode("JVZ7CHJ"));
    const { root, read } = source;
    return {
        snapshot() {
            return {
                track: root.plan({ property: 'opacity', read }).track(),
                elapsed: root.elapsed(),
                paused: root.paused,
                running: root.running,
                value: read(root.raw()),
            };
        },
        subscribe(listener) {
            root.listeners.add(listener);
            return () => {
                root.listeners.delete(listener);
            };
        },
    };
}
function release(binding) {
    binding.root.bindings.delete(binding);
    binding.view.off('loaded', binding.sync);
    const properties = bound.get(binding.view);
    if (properties?.get(binding.property) === binding)
        properties.delete(binding.property);
    binding.cleanup?.();
    binding.root.settle();
}
/** A regular animation on a bound property takes it over; the value keeps its other bindings. */
export function detachBindings(view, properties) {
    const map = bound.get(view);
    if (!map)
        return;
    for (const property of properties) {
        const binding = map.get(property);
        if (binding)
            release(binding);
    }
}
/** Read existing binding topology without subscribing or constructing new tracks. */
export function inspectViewBindings(view) {
    const describe = (source, depth = 0) => ({
        identity: source.root,
        kind: source.root instanceof SpringRoot ? 'live spring' : 'motion value',
        value: source.root.raw(),
        mappings: source.mappings.map((mapping) => ({
            ...mapping,
            input: [...mapping.input],
            output: [...mapping.output],
        })),
        input: source.root instanceof SpringRoot && depth < 8
            ? describe(source.root.input, depth + 1)
            : undefined,
    });
    return [...(bound.get(view)?.values() ?? [])].map((binding) => ({
        property: binding.property,
        source: describe(binding.source ?? binding.root),
        value: binding.read(binding.root.raw()),
    }));
}
function mapping(input, output, options = {}) {
    if (!Array.isArray(input) || !Array.isArray(output) || input.length < 2)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'to() needs at least two input and output values.' : joltErrorCode("JJYGXIA"));
    if (input.length !== output.length)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `to() has ${input.length} inputs but ${output.length} outputs; give one output per input.` : joltErrorCode("JN6OFWN"));
    if (input.some((value) => !Number.isFinite(value)))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'to() inputs must all be finite numbers.' : joltErrorCode("JIDA3VI"));
    const descending = input[input.length - 1] < input[0];
    if (input.some((value, i) => i > 0 && (descending ? value > input[i - 1] : value < input[i - 1])))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'to() inputs must be monotonic (ascending or descending); ranges cannot change direction.' : joltErrorCode("J5SEZ5X"));
    // Normalize pairs together, without changing caller-owned arrays or duplicate-stop rules.
    if (descending) {
        input = [...input].reverse();
        output = [...output].reverse();
    }
    const color = typeof output[0] !== 'number';
    const numbers = color ? output.map((value) => parseColor(value)) : output;
    if (!color &&
        numbers.some((value) => typeof value !== 'number' || !Number.isFinite(value)))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'to() outputs must all be finite numbers, or all colors.' : joltErrorCode("J9EB78R"));
    const mixers = color
        ? numbers.slice(1).map((value, i) => colorMixer(numbers[i], value))
        : undefined;
    const clamp = color || options.clamp !== false;
    const last = input.length - 1;
    const read = (value) => {
        if (clamp && value <= input[0])
            return numbers[0];
        if (clamp && value >= input[last])
            return numbers[last];
        let i = 0;
        while (i < last - 1 && value > input[i + 1])
            i++;
        const span = input[i + 1] - input[i];
        const t = span > 0 ? (value - input[i]) / span : value < input[i] ? 0 : 1;
        if (mixers)
            return mixers[i](Math.min(1, Math.max(0, t)));
        return numbers[i] + (numbers[i + 1] - numbers[i]) * t;
    };
    return { read, color, input, numbers };
}
function springOf(name) {
    if (!Object.hasOwn(springs, name))
        throw new Error(process.env.NODE_ENV !== 'production' ? `Unknown spring "${name}".` : joltErrorCode("J2I45DQ"));
    return springs[name];
}
const scrollDiagnostics = new WeakMap();
const scrollProfileTime = () => globalThis.performance?.now() ?? getDriver().now();
/** Development audit; counts Jolt callbacks, not events emitted independently by NativeScript Core. */
export function inspectScrollValue(value, profile) {
    return scrollDiagnostics.get(value)?.(profile);
}
export function scrollValue(scrollView, options = {}) {
    if (!options ||
        typeof options !== 'object' ||
        Object.keys(options).some((key) => !['axis', 'execution', 'rowHeight'].includes(key)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected scroll value options.' : joltErrorCode("J44MKI9"));
    const axis = options.axis ?? 'y', execution = options.execution ?? 'auto', rowHeight = options.rowHeight ?? 0;
    if (axis !== 'x' && axis !== 'y')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scroll axis must be "x" or "y".' : joltErrorCode("JM72Q45"));
    if (!['auto', 'native', 'javascript'].includes(execution) ||
        !Number.isFinite(rowHeight) ||
        rowHeight < 0)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a valid execution path and a nonnegative fixed rowHeight.' : joltErrorCode("JMU1340"));
    const native = execution !== 'javascript' && nativeScrollAvailable();
    if (!native && execution === 'native')
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Native scroll values need rebuilt Jolt classes.' : joltErrorCode("JZRIXED"));
    const initial = new Root(0), root = native ? new SpringRoot(initial, { duration: 0 }) : initial;
    const disposeRoot = root.dispose.bind(root);
    let source, handle, ended = false, background = false;
    let updates = 0, callbacks = 0;
    let profiling = false, minimum = 0, maximum = 0;
    const producerMs = [];
    const adjusted = (offset) => {
        const inset = isIOS ? source?.nativeViewProtected?.adjustedContentInset : undefined;
        return offset + (inset ? (axis === 'x' ? inset.left : inset.top) : 0);
    };
    const read = () => {
        if (handle) {
            handle.refresh();
            return;
        }
        if (!(source instanceof ScrollView) || native)
            return;
        const offset = adjusted(axis === 'x' ? source.horizontalOffset : source.verticalOffset);
        if (Number.isFinite(offset) && offset !== root.raw()) {
            updates++;
            root.set(offset);
        }
    };
    const onScroll = (event) => {
        if (ended || background)
            return;
        const started = profiling ? scrollProfileTime() : 0;
        callbacks++;
        const scroll = event, offset = adjusted(axis === 'x' ? scroll.scrollX : scroll.scrollY);
        if (Number.isFinite(offset) && offset !== root.raw()) {
            updates++;
            root.set(offset);
            minimum = Math.min(minimum, offset);
            maximum = Math.max(maximum, offset);
            if (profiling && producerMs.length < 256)
                producerMs.push(scrollProfileTime() - started);
        }
    };
    const observe = () => handle?.observe(root.observed);
    const detachNative = () => {
        handle?.dispose();
        handle = undefined;
    };
    const attach = () => {
        if (ended || background)
            return;
        if (!native) {
            read();
            return;
        }
        if (handle || !source?.isLoaded || !source.nativeViewProtected)
            return;
        handle = createNativeScrollSource(source, root.node, axis, rowHeight, () => root.notify());
        observe();
        if (profiling)
            handle.profile?.(true);
        root.notify();
    };
    const suspend = () => {
        background = true;
        handle?.enabled(false);
    };
    const resume = () => {
        background = false;
        attach();
        handle?.enabled(true);
        read();
    };
    const detach = () => {
        detachNative();
        source?.off(ScrollView.scrollEvent, onScroll);
        source?.off('loaded', attach);
        source?.off('unloaded', detachNative);
        source = undefined;
    };
    const ref = (target) => {
        if (ended) {
            if (target === null)
                return;
            throw new Error(process.env.NODE_ENV !== 'production' ? 'The scroll value is disposed.' : joltErrorCode("JBVU08N"));
        }
        const next = target === null ? undefined : toViews(target)[0];
        if (next === source)
            return;
        if (next && !native && !(next instanceof ScrollView))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'JavaScript scroll values require a NativeScript ScrollView; native list input needs rebuilt classes.' : joltErrorCode("JTEPXYN"));
        detach();
        source = next;
        if (!native)
            source?.on(ScrollView.scrollEvent, onScroll);
        source?.on('loaded', attach);
        source?.on('unloaded', detachNative);
        try {
            attach();
        }
        catch (error) {
            detach();
            throw error;
        }
    };
    const dispose = () => {
        if (ended)
            return;
        ended = true;
        detach();
        root.observationListeners.delete(observe);
        Application.off(Application.suspendEvent, suspend);
        Application.off(Application.resumeEvent, resume);
        disposeRoot();
        if (native)
            initial.dispose();
    };
    root.observationListeners.add(observe);
    Application.on(Application.suspendEvent, suspend);
    Application.on(Application.resumeEvent, resume);
    const result = Object.assign(root, {
        ref,
        dispose,
        refresh: read,
        execution: native ? 'native' : 'javascript',
    });
    scrollDiagnostics.set(result, (profile) => {
        if (profile !== undefined) {
            profiling = profile;
            producerMs.length = 0;
            minimum = maximum = root.raw();
            handle?.profile?.(profile);
        }
        return (handle?.snapshot() ?? {
            offset: root.raw(),
            updates,
            callbacks,
            minimum,
            maximum,
            producerMs: [...producerMs],
        });
    });
    try {
        if (scrollView)
            ref(scrollView);
    }
    catch (error) {
        dispose();
        throw error;
    }
    return result;
}
valueHooks.current = {
    is: isMotionValue,
    derived: Derived,
    animate: (value, animation, options) => asRoot(value).animate(animation, options),
    stop: (value, layer) => asRoot(value).stop(layer),
    set: (value, next) => asRoot(value).set(next),
    detach: detachBindings,
};
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=motion-value.js.map