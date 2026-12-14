import { onDestroy } from 'svelte';
import { writable } from 'svelte/store';
import { animateBinding, presenceBinding, motionBinding, pressBinding, hoverBinding, inViewBinding, } from '../frameworks/binding.js';
/** Svelte DOM actions; each action owns only its own resources. */
export function animate(node, value) {
    return animateBinding(node, value);
}
export function press(node, value) {
    return pressBinding(node, value);
}
export function hover(node, value) {
    return hoverBinding(node, value);
}
export function inView(node, value) {
    return inViewBinding(node, value);
}
/** Create actions borrowing an application-owned runtime. */
export function createActions(options) {
    return {
        motion: (node, setup) => motionBinding(node, setup, options),
        animate: (node, value) => animateBinding(node, value, options),
        press: (node, value) => pressBinding(node, value, options),
        hover: (node, value) => hoverBinding(node, value, options),
        inView: (node, value) => inViewBinding(node, value, options),
    };
}
/** Scoped setup for values, pointer, drag, scroll, timelines, layout and diagnostics. */
export function motion(node, setup) {
    return motionBinding(node, setup);
}
/** A readable retained-presence store plus its DOM action. Create during component initialization. */
export function createPresence(initial, options = {}) {
    const retained = writable(initial);
    let present = initial, disposed = false, binding;
    function destroy() {
        if (disposed)
            return;
        disposed = true;
        binding?.destroy();
        binding = undefined;
    }
    onDestroy(destroy);
    return {
        subscribe: retained.subscribe,
        set(next) {
            if (disposed)
                return;
            present = next;
            if (next)
                retained.set(true);
            binding?.update(next);
            if (!binding && !next)
                retained.set(false);
        },
        presence(node) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Presence owner is disposed.' : joltErrorCode("J0YPSRE"));
            if (binding)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Presence requires exactly one root.' : joltErrorCode("JO1H5TE"));
            const current = presenceBinding(node, present, () => {
                if (!present && !disposed)
                    retained.set(false);
            }, options);
            binding = current;
            return {
                destroy() {
                    current.destroy();
                    if (binding === current)
                        binding = undefined;
                },
            };
        },
        destroy,
    };
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=index.js.map