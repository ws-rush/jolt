// WinRT events on the Node-API projection have one delegate slot. Share it
// among Jolt subscriptions and preserve the handler already installed by the app.
const events = new WeakMap();
function listen(target, name, listener) {
    let slots = events.get(target);
    if (!slots)
        events.set(target, (slots = new Map()));
    let slot = slots.get(name);
    if (!slot) {
        const previous = target[name];
        const listeners = new Set();
        const dispatch = (...args) => {
            if (typeof previous === 'function')
                previous.apply(target, args);
            for (const callback of [...listeners])
                callback(...args);
        };
        target[name] = dispatch;
        slot = {
            listeners,
            detach: () => {
                target[name] = previous ?? null;
            },
        };
        slots.set(name, slot);
    }
    slot.listeners.add(listener);
    return () => {
        if (slot.listeners.delete(listener) && !slot.listeners.size) {
            slot.detach();
            slots.delete(name);
        }
    };
}
/** Layout slot in parent coordinates, before RenderTransform. */
export function layoutFrame(target, windows) {
    const slot = windows.UI.Xaml.Controls.Primitives.LayoutInformation.GetLayoutSlot(target);
    return { x: slot.X, y: slot.Y, width: slot.Width, height: slot.Height };
}
export function scrollSource(scrollViewer) {
    return {
        viewport: () => ({
            x: scrollViewer.HorizontalOffset,
            y: scrollViewer.VerticalOffset,
            width: scrollViewer.ViewportWidth,
            height: scrollViewer.ViewportHeight,
        }),
        frame(target) {
            const element = target;
            const at = element
                .TransformToVisual(scrollViewer.Content)
                .TransformPoint({ X: 0, Y: 0 });
            return {
                x: at.X,
                y: at.Y,
                width: element.ActualWidth,
                height: element.ActualHeight,
            };
        },
        subscribe: (listener) => listen(scrollViewer, 'ViewChanged', listener),
    };
}
export function pointerSource(view) {
    return {
        subscribe(listener) {
            const update = (sender, args) => {
                const p = (args ?? sender).GetCurrentPoint(view).Position;
                if (!view.ActualWidth || !view.ActualHeight)
                    return listener(null);
                listener({
                    x: Math.max(-1, Math.min(1, (2 * p.X) / view.ActualWidth - 1)),
                    y: Math.max(-1, Math.min(1, (2 * p.Y) / view.ActualHeight - 1)),
                });
            };
            const entered = listen(view, 'PointerEntered', update);
            const moved = listen(view, 'PointerMoved', update);
            const exited = listen(view, 'PointerExited', () => listener(null));
            return () => {
                moved();
                entered();
                exited();
            };
        },
    };
}
/** XamlRoot is available once the element is attached to the host. */
export function observeHostVisibility(element, changed) {
    let detach;
    let unloaded = false;
    function attach() {
        detach?.();
        detach = undefined;
        const root = element.XamlRoot;
        if (!root || typeof root.IsHostVisible !== 'boolean') {
            if (unloaded)
                changed(true);
            unloaded = false;
            return;
        }
        // Some XAML Islands hosts never expose a visible root. They forward
        // suspension explicitly through the owner. Start observing hide only
        // after this root has reported that it is on screen.
        let presented = false;
        if (unloaded)
            changed(true);
        unloaded = false;
        const read = () => {
            if (root.IsHostVisible)
                presented = true;
            if (presented)
                changed(root.IsHostVisible);
        };
        detach = listen(root, 'Changed', read);
        read();
    }
    attach();
    // WinRT's projected events can be writable even when Proxy.has reports false.
    const load = listen(element, 'Loaded', attach);
    const unload = listen(element, 'Unloaded', () => {
        unloaded = true;
        detach?.();
        detach = undefined;
        changed(false);
    });
    return () => {
        load?.();
        unload?.();
        detach?.();
    };
}
//# sourceMappingURL=windows-region.js.map