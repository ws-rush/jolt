import { renderedAncestors } from './geometry.js';
/**
 * Pointer types a library-owned gesture accepts, by its options object. A gesture
 * that leaves touch out also leaves the surface's `touch-action` to the browser.
 */
export const gesturePointers = new WeakMap();
export function inputBlocked(target, document = target.ownerDocument) {
    if (!target.isConnected ||
        target.ownerDocument !== document ||
        target.matches(':disabled') ||
        !target.getClientRects().length)
        return true;
    for (const node of renderedAncestors(target))
        if (node.hasAttribute('inert') ||
            node.getAttribute('aria-disabled') === 'true' ||
            node.getAttribute('aria-busy') === 'true')
            return true;
    return false;
}
export function inputChild(event, target) {
    const Element = target.ownerDocument.defaultView
        .Element;
    for (const node of event.composedPath()) {
        if (node === target)
            break;
        if (node instanceof Element &&
            node.matches('button,a[href],input,select,textarea,[contenteditable],[role="button"]'))
            return true;
    }
    return false;
}
/** Restore only the exact value still owned here, including its priority. */
export function ownStyle(target, property, value) {
    const style = target.style, before = style.getPropertyValue(property), priority = style.getPropertyPriority(property);
    style.setProperty(property, value);
    return () => {
        if (style.getPropertyValue(property) === value &&
            !style.getPropertyPriority(property)) {
            if (before)
                style.setProperty(property, before, priority);
            else
                style.removeProperty(property);
        }
    };
}
export function ownAttribute(target, name, value) {
    const before = target.getAttribute(name);
    target.setAttribute(name, value);
    return () => {
        if (target.getAttribute(name) === value) {
            if (before === null)
                target.removeAttribute(name);
            else
                target.setAttribute(name, before);
        }
    };
}
export function inputEvents(target) {
    const view = target.ownerDocument.defaultView;
    const abort = new view.AbortController();
    return {
        view,
        on(node, type, callback, passive = true, capture = false) {
            node.addEventListener(type, callback, {
                signal: abort.signal,
                passive,
                capture,
            });
        },
        dispose: () => abort.abort(),
    };
}
export function releasePointer(target, id) {
    if (target.hasPointerCapture(id))
        target.releasePointerCapture(id);
}
/** Cleanup keeps running after one resource fails; callers still receive the failure. */
export function cleanupResources(actions) {
    const errors = [];
    for (const action of actions)
        try {
            action();
        }
        catch (error) {
            errors.push(error);
        }
    if (errors.length)
        throw new AggregateError(errors, 'Interaction cleanup failed.');
}
//# sourceMappingURL=interaction.js.map