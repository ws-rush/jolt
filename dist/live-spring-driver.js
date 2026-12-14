import { extensions } from './extensions.js';
import { isAndroid } from '@nativescript/core';
import { isLivePaint, livePaintConfig } from './live-paint.js';
import { retainInteractiveLayout } from './driver/ios-layout.js';
let override;
export function setLiveSpringDriver(driver) {
    override = driver;
    extensions.live = syncLiveSprings;
}
export function liveSpringDriver() {
    if (override)
        return override;
    if (!available())
        throw new Error(process.env.NODE_ENV !== 'production' ? 'springValue() needs the Jolt native classes. Rebuild the native app after upgrading Jolt.' : joltErrorCode("JG4T6BU"));
    return nativeDriver;
}
/** Native composition is optional: an app binary without the classes keeps sampled playback. */
export function liveComposition() {
    return override ?? (available() ? nativeDriver : undefined);
}
export const stillPhysics = {
    stiffness: 100,
    damping: 20,
    mass: 1,
    restDelta: 0.001,
    restSpeed: 0.01,
};
function available() {
    return isAndroid
        ? typeof org !== 'undefined' &&
            typeof org.rafaelaugusto.jolt.LiveSpring === 'function'
        : typeof JoltLiveSpring !== 'undefined';
}
/** Native views with live bindings. A view without one has nothing to sync. */
const boundViews = new WeakMap();
/** Registers a native view whose live bindings must be reapplied when its layout changes. */
export function retainBound(native) {
    boundViews.set(native, (boundViews.get(native) ?? 0) + 1);
    extensions.live = syncLiveSprings;
    let released = false;
    return () => {
        if (released)
            return;
        released = true;
        boundViews.set(native, boundViews.get(native) - 1);
    };
}
export function syncLiveSprings(view) {
    if (override)
        override.sync(view);
    else if (view.nativeViewProtected &&
        boundViews.get(view.nativeViewProtected) &&
        available())
        nativeDriver.sync(view);
}
/** Validate every loaded native target before bind() replaces any existing owner. */
export function validateLivePaintRuntime(view, property) {
    if (override || !isLivePaint(property) || !view.nativeViewProtected)
        return;
    if (!isAndroid) {
        if (typeof JoltLivePaint === 'undefined')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Live paint needs rebuilt Jolt native classes.' : joltErrorCode("JGX0VT3"));
        return;
    }
    const colors = ['backgroundColor', 'borderColor', 'color'];
    const color = colors.indexOf(property);
    const channels = [
        'borderRadius',
        'borderWidth',
        'elevation',
        'translationZ',
        'borderTopLeftRadius',
        'borderTopRightRadius',
        'borderBottomRightRadius',
        'borderBottomLeftRadius',
        'borderTopWidth',
        'borderRightWidth',
        'borderBottomWidth',
        'borderLeftWidth',
    ];
    const target = color >= 0
        ? new org.rafaelaugusto.jolt.ColorTarget(view.nativeViewProtected, color, 0)
        : new org.rafaelaugusto.jolt.DecorationTarget(view.nativeViewProtected, channels.indexOf(property), 0, 0);
    if (!target.isSupported())
        throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported native live paint target for ${property}.` : joltErrorCode("JVW5YRH"));
}
const handles = new WeakMap();
/** Internal native input connection; never exposes handles through the public value API. */
export function nativeLiveNode(node) {
    const handle = handles.get(node);
    if (!handle)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'A gesture needs a native live value node.' : joltErrorCode("J6CGPIL"));
    return handle;
}
const nativeDriver = {
    create(initial, physics, reduced) {
        const { stiffness, damping, mass, restDelta, restSpeed } = physics;
        if (isAndroid) {
            const native = new org.rafaelaugusto.jolt.LiveSpring(initial, stiffness, damping, mass, restDelta, restSpeed, reduced);
            const node = {
                compute: (sources, program) => {
                    const inputs = Array.create(org.rafaelaugusto.jolt.LiveSpring, sources.length);
                    sources.forEach((source, i) => {
                        inputs[i] = handles.get(source);
                    });
                    native.compute(inputs, JSON.stringify(program));
                },
                position: () => native.getPosition(),
                velocity: () => native.getVelocity(),
                moving: () => native.isMoving(),
                follow: (source, maps) => native.follow(handles.get(source), JSON.stringify(maps)),
                update: (input) => input.running
                    ? native.updateInput(JSON.stringify(input))
                    : native.setTarget(input.value),
                inputs: (rest, inputs) => native.setInputs(rest, JSON.stringify(inputs)),
                reduced: (value) => native.setReduced(value),
                paused: (value) => native.setPaused(value),
                rest: () => native.rest?.(),
                bind(view, property, maps) {
                    const binding = native.bind(view.nativeViewProtected, property, JSON.stringify(maps));
                    const release = retainBound(view.nativeViewProtected);
                    return {
                        value: () => binding.getValue(),
                        layers: (inputs) => binding.setLayers(JSON.stringify(inputs)),
                        cancel: () => {
                            binding.cancel();
                            release();
                        },
                    };
                },
                dispose: () => native.dispose(),
            };
            handles.set(node, native);
            return node;
        }
        const native = JoltLiveSpring.createStiffnessDampingMassRestDeltaRestSpeedReduced(initial, stiffness, damping, mass, restDelta, restSpeed, reduced);
        const node = {
            compute: (sources, program) => {
                const inputs = NSMutableArray.alloc().initWithCapacity(sources.length);
                sources.forEach((source) => inputs.addObject(handles.get(source)));
                native.computeProgram(inputs, JSON.stringify(program));
            },
            position: () => native.position,
            velocity: () => native.velocity,
            moving: () => native.moving,
            follow: (source, maps) => native.followMappings(handles.get(source), JSON.stringify(maps)),
            update: (input) => input.running
                ? native.updateInput(JSON.stringify(input))
                : native.setTarget(input.value),
            inputs: (rest, inputs) => native.setInputsRest(JSON.stringify(inputs), rest),
            reduced: (value) => native.setReduced(value),
            paused: (value) => native.setPaused(value),
            rest: () => native.rest?.(),
            bind(view, property, maps) {
                if (isLivePaint(property)) {
                    if (typeof JoltLivePaint === 'undefined')
                        throw new Error(process.env.NODE_ENV !== 'production' ? 'Live paint needs rebuilt Jolt native classes.' : joltErrorCode("JGX0VT3"));
                    JoltLivePaint.configureConfigBorder(view.nativeViewProtected, livePaintConfig(view), view.nativeViewProtected.borderLayer ?? null);
                }
                const releaseLayout = retainInteractiveLayout(view);
                let binding;
                try {
                    binding = native.bindPropertyMappings(view.nativeViewProtected, property, JSON.stringify(maps));
                }
                catch (error) {
                    releaseLayout();
                    throw error;
                }
                const release = retainBound(view.nativeViewProtected);
                return {
                    value: () => binding.value,
                    layers: (inputs) => binding.setLayers(JSON.stringify(inputs)),
                    cancel: () => {
                        binding.cancel();
                        releaseLayout();
                        release();
                    },
                };
            },
            dispose: () => native.dispose(),
        };
        handles.set(node, native);
        return node;
    },
    sync(view) {
        if (isAndroid)
            org.rafaelaugusto.jolt.LiveSpring.sync(view.nativeViewProtected);
        else {
            if (typeof JoltLivePaint !== 'undefined')
                JoltLivePaint.refreshConfigBorder(view.nativeViewProtected, livePaintConfig(view), view.nativeViewProtected.borderLayer ?? null);
            JoltLiveSpring.sync(view.nativeViewProtected);
        }
    },
};
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=live-spring-driver.js.map