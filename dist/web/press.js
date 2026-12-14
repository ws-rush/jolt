import { coordinateTouch } from './gesture-coordination.js';
import { GestureArbiter, registerGestureEndpoints } from '../core/gesture-relations.js';
import { renderedAncestors } from './geometry.js';
const contacts = new WeakMap();
/** A drag admitted from a press target cancels feedback for that contact only. */
export function cancelPressContact(target, pointer) {
    for (const cancel of contacts.get(target) ?? [])
        cancel(pointer);
}
export function validatePressState(state) {
    if (!state || typeof state !== 'object')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected press state.' : joltErrorCode("J0L59OV"));
    for (const name of ['disabled', 'loading'])
        if (state[name] !== undefined && typeof state[name] !== 'boolean')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `${name} must be boolean.` : joltErrorCode("JN51BF3"));
}
/** Input only: the context owns the private contribution and finite playback. */
export function createPress(target, values, options, animate, remove, feedback = () => { }) {
    const view = target.ownerDocument.defaultView;
    const document = target.ownerDocument;
    const abort = new view.AbortController();
    const neutral = Object.fromEntries(Object.keys(values).map((p) => [p, p === 'opacity' || p.startsWith('scale') ? 1 : 0]));
    let state = { disabled: options.disabled, loading: options.loading };
    let pointer;
    let key;
    let pressed = false;
    let disposed = false;
    let animation;
    const peer = new GestureArbiter(() => cancel(), () => coordinateTouch(target));
    const blocked = () => state.disabled ||
        state.loading ||
        target.matches(':disabled') ||
        target.getAttribute('aria-busy') === 'true' ||
        [...renderedAncestors(target)].some((node) => node instanceof view.Element &&
            (node.hasAttribute('inert') || node.getAttribute('aria-disabled') === 'true'));
    const change = (next) => {
        if (disposed || next === pressed)
            return;
        // Let runtime transactions validate/prepare before committing the input state.
        const nextAnimation = animate(next ? values : neutral);
        pressed = next;
        animation = nextAnimation;
        if (next)
            feedback();
    };
    const cancel = () => {
        pointer = undefined;
        key = undefined;
        change(false);
        peer.fail();
    };
    const cancelContact = (id) => {
        if (pointer === id)
            cancel();
    };
    let activeContacts = contacts.get(target);
    if (!activeContacts)
        contacts.set(target, (activeContacts = new Set()));
    activeContacts.add(cancelContact);
    const listen = (node, type, callback, capture = false) => node.addEventListener(type, callback, {
        signal: abort.signal,
        capture,
        passive: true,
    });
    listen(target, 'pointerdown', (event) => {
        if (disposed ||
            event.defaultPrevented ||
            blocked() ||
            pointer !== undefined ||
            key ||
            !event.isPrimary ||
            event.button !== 0)
            return;
        // A card's nested control owns its own interaction.
        for (const node of event.composedPath()) {
            if (node === target)
                break;
            if (node instanceof view.Element &&
                node.matches('button, a[href], input, select, textarea, [contenteditable], [role="button"]'))
                return;
        }
        peer.begin(event.pointerId);
        change(true);
        pointer = event.pointerId;
    });
    const endPointer = (event) => {
        if (event.pointerId === pointer) {
            if (event.type === 'pointerup')
                peer.request(() => peer.finish());
            cancel();
        }
    };
    // No explicit pointer capture: preserve native click hit-testing on release.
    // Touch's implicit capture and scroll cancellation remain the browser's job.
    listen(view, 'pointerup', endPointer, true);
    listen(view, 'pointercancel', endPointer, true);
    listen(target, 'lostpointercapture', endPointer);
    listen(target, 'pointerleave', (event) => {
        if (event.pointerType === 'mouse')
            endPointer(event);
    });
    listen(view, 'pointermove', (event) => {
        if (event.pointerId === pointer && !(event.buttons & 1))
            cancel();
    }, true);
    listen(target, 'keydown', (event) => {
        if (!(target instanceof view.HTMLButtonElement) ||
            event.composedPath()[0] !== target ||
            event.defaultPrevented ||
            event.repeat ||
            event.isComposing ||
            blocked() ||
            pointer !== undefined ||
            key ||
            ![' ', 'Enter'].includes(event.key))
            return;
        change(true);
        key = event.key;
    });
    listen(view, 'keyup', (event) => {
        if (event.key === key)
            cancel();
    }, true);
    listen(target, 'blur', cancel);
    listen(view, 'blur', cancel);
    listen(document, 'visibilitychange', () => {
        if (document.hidden)
            cancel();
    });
    const scroll = (event) => {
        if (pointer !== undefined &&
            (event.target === document ||
                [...renderedAncestors(target)].includes(event.target)))
            cancel();
    };
    listen(document, 'scroll', scroll, true);
    // Scroll events do not cross shadow boundaries. Follow connected reparenting.
    let scrollRoot;
    const watchRoot = () => {
        const next = target.getRootNode();
        if (next === scrollRoot)
            return;
        scrollRoot?.removeEventListener('scroll', scroll, true);
        scrollRoot = next;
        if (next !== document)
            next.addEventListener('scroll', scroll, { capture: true, passive: true });
    };
    watchRoot();
    const detach = () => {
        activeContacts.delete(cancelContact);
        if (!activeContacts.size)
            contacts.delete(target);
        peer.dispose();
        disposed = true;
        pressed = false;
        pointer = undefined;
        key = undefined;
        abort.abort();
        scrollRoot?.removeEventListener('scroll', scroll, true);
        scrollRoot = undefined;
    };
    const handle = {
        get pressed() {
            return pressed;
        },
        get animation() {
            return animation;
        },
        update(next) {
            if (disposed)
                return;
            validatePressState(next);
            state = { ...state, ...next };
            if (blocked())
                cancel();
        },
        dispose() {
            if (disposed)
                return;
            remove();
            detach();
        },
    };
    registerGestureEndpoints(handle, (kind = 'tap') => {
        if (kind !== 'tap')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Press exposes a tap recognizer.' : joltErrorCode("JLHJDQR"));
        return peer;
    });
    return {
        handle,
        detach,
        refresh: () => {
            if (!disposed) {
                watchRoot();
                if (blocked())
                    cancel();
            }
        },
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=press.js.map