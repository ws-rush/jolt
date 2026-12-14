import { animate, toView } from '../animate.js';
import { scopeOwnership } from '../scope-ownership.js';
import { press } from '../press.js';
import { isValue } from '../value-hooks.js';
const split = (value) => Array.isArray(value)
    ? [value[0], value[1]]
    : [value];
function same(a, b) {
    if (Object.is(a, b))
        return true;
    if (isValue(a) || isValue(b))
        return false;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object')
        return false;
    if (Array.isArray(a) !== Array.isArray(b))
        return false;
    const keys = Object.keys(a);
    return (keys.length === Object.keys(b).length &&
        keys.every((key) => Object.hasOwn(b, key) &&
            same(a[key], b[key])));
}
/** Shared native ownership; each framework only supplies mount/update/disposal. */
export function animateBinding(target, initial) {
    const view = toView(target), [scope, startOwned] = scopeOwnership();
    let value = initial, pending = initial !== undefined, destroyed = false;
    let current;
    const play = () => {
        if (destroyed || !view.isLoaded || !pending)
            return current;
        pending = false;
        if (value === undefined) {
            scope.reset();
            current = undefined;
        }
        else {
            const [animation, options] = split(value);
            current = startOwned(() => animate(view, animation, options));
        }
        return current;
    };
    const loaded = () => {
        if (!destroyed) {
            scope.resume();
            play();
        }
    };
    const unloaded = () => {
        if (!destroyed)
            scope.suspend();
    };
    const destroy = () => {
        if (destroyed)
            return;
        destroyed = true;
        view.off('loaded', loaded);
        view.off('unloaded', unloaded);
        scope.dispose();
    };
    view.on('loaded', loaded);
    view.on('unloaded', unloaded);
    try {
        if (view.isLoaded)
            play();
        else
            scope.suspend();
    }
    catch (error) {
        destroy();
        throw error;
    }
    return {
        get current() {
            return current;
        },
        update(next, replay = false) {
            if (destroyed)
                return;
            if (!replay && same(value, next))
                return current;
            value = next;
            pending = true;
            return play();
        },
        destroy,
    };
}
export function pressBinding(target, initial) {
    const view = toView(target), [scope] = scopeOwnership();
    let destroyed = false, release;
    const loaded = () => {
        if (!destroyed)
            scope.resume();
    };
    const unloaded = () => {
        if (!destroyed)
            scope.suspend();
    };
    view.on('loaded', loaded);
    view.on('unloaded', unloaded);
    if (!view.isLoaded)
        scope.suspend();
    let previous;
    let attached = false;
    const update = (value) => {
        if (destroyed)
            return;
        if (attached && same(previous, value))
            return;
        release?.();
        release = scope.use(() => value === undefined ? press(view) : press(view, ...split(value)));
        previous = value;
        attached = true;
    };
    const destroy = () => {
        if (destroyed)
            return;
        destroyed = true;
        view.off('loaded', loaded);
        view.off('unloaded', unloaded);
        scope.dispose();
    };
    try {
        update(initial);
    }
    catch (error) {
        destroy();
        throw error;
    }
    return {
        update,
        destroy,
    };
}
//# sourceMappingURL=native-binding.js.map