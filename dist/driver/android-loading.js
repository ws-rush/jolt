import { onReducedMotion, reducedMotion } from '../config.js';
const live = new WeakMap();
/** Internal diagnostic seam for native conformance, not a public animation API. */
export function currentAndroidLoop(view) {
    return live.get(view);
}
export function androidLoopAvailable(name) {
    return typeof org !== 'undefined' && !!org.rafaelaugusto?.jolt?.[name];
}
/** Keeps one native looping layer on the view while it is loaded, attached and sized. */
export function androidLoop(view, owners, create) {
    let stopped = false, queued = false, held = false;
    let layer, target, unwatch;
    const remove = () => {
        unwatch?.();
        unwatch = undefined;
        const native = layer;
        layer = target = undefined;
        if (!native)
            return;
        if (live.get(view) === native)
            live.delete(view);
        native.dispose();
    };
    const stop = () => {
        if (stopped)
            return;
        stopped = true;
        view.off('loaded', schedule);
        view.off('layoutChanged', schedule);
        view.off('unloaded', remove);
        if (owners.get(view) === stop)
            owners.delete(view);
        remove();
    };
    const update = () => {
        if (!view.isLoaded)
            return;
        const native = view.nativeViewProtected;
        if (target && target !== native)
            remove();
        if (!native?.isAttachedToWindow() ||
            native.getWidth() <= 0 ||
            native.getHeight() <= 0)
            return;
        if (!layer) {
            target = native;
            layer = create(native);
            live.set(view, layer);
            layer.setHeld(held);
            unwatch = onReducedMotion(schedule);
        }
        layer.setAnimated(!reducedMotion());
    };
    function schedule() {
        if (stopped || queued)
            return;
        queued = true;
        void Promise.resolve().then(() => {
            queued = false;
            if (stopped)
                return;
            try {
                update();
            }
            catch (error) {
                stop();
                throw error;
            }
        });
    }
    owners.set(view, stop);
    view.on('loaded', schedule);
    view.on('layoutChanged', schedule);
    view.on('unloaded', remove);
    schedule();
    return {
        get ended() {
            return stopped;
        },
        stop,
        hold(next) {
            held = next;
            layer?.setHeld(next);
        },
    };
}
//# sourceMappingURL=android-loading.js.map