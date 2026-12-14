import { createViewportEntrance, } from './viewport.js';
export function createItemsAnimation(input, animation, options, host) {
    if (typeof options !== 'string' &&
        (!options || typeof options !== 'object' || Array.isArray(options)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected item animation options.' : joltErrorCode("JEG3S7M"));
    const { once = false, root, rootMargin, threshold, disabled, ...motion } = typeof options === 'string' ? {} : options;
    if (motion.stagger !== undefined)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'animateItems animates each row as it appears; stagger has no effect.' : joltErrorCode("J1CNL3U"));
    const transition = typeof options === 'string' ? options : motion;
    let rows = [];
    let objects = new WeakSet();
    const keys = new Set();
    const seen = (key) => typeof key === 'object' ? objects.has(key) : keys.has(key);
    const remember = (key) => typeof key === 'object' ? objects.add(key) : keys.add(key);
    const prepare = (items) => {
        host.assert();
        if (!Array.isArray(items))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'animateItems needs an array of keyed rows.' : joltErrorCode("JMYJMPH"));
        const unique = new Set();
        const previous = new Map(rows.map((row) => [row.key, row]));
        const next = items.map((row) => {
            if (!row ||
                typeof row !== 'object' ||
                !('key' in row) ||
                !(typeof row.key === 'string' ||
                    (typeof row.key === 'number' && Number.isFinite(row.key)) ||
                    (typeof row.key === 'object' && row.key !== null)))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Each row needs a string, finite number or object identity.' : joltErrorCode("JPFP9CT"));
            if (unique.has(row.key))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Item identities must be unique.' : joltErrorCode("JOCYXXD"));
            unique.add(row.key);
            const old = previous.get(row.key);
            return {
                key: row.key,
                target: row.target,
                token: old && old.target === row.target ? old.token : {},
            };
        });
        const play = host.prepare(next.map((row) => row.target), animation, transition);
        return { next, play };
    };
    let prepared = prepare(input);
    rows = prepared.next;
    const viewport = createViewportEntrance(rows.map((row) => row.target), { once, root, rootMargin, threshold, disabled }, {
        ...host,
        forget() {
            keys.clear();
            objects = new WeakSet();
            rows = [];
            prepared = {
                next: [],
                play() {
                    throw new Error(process.env.NODE_ENV !== 'production' ? 'Item animation is disposed.' : joltErrorCode("J0UUEI3"));
                },
            };
            host.forget();
        },
        play(index) {
            const row = rows[index];
            const settle = once && seen(row.key);
            const animation = prepared.play(index, settle);
            remember(row.key);
            return animation;
        },
    }, rows.map((row) => row.token));
    const controller = {
        get disposed() {
            return viewport.disposed;
        },
        get suspended() {
            return viewport.suspended;
        },
        get pending() {
            return viewport.pending;
        },
        get completed() {
            return viewport.completed;
        },
        update(items) {
            if (viewport.disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Item animation is disposed.' : joltErrorCode("J0UUEI3"));
            const next = prepare(items);
            prepared = next;
            rows = next.next;
            viewport.reconcile(rows.map((row) => row.target), rows.map((row) => row.token));
        },
        forget(key) {
            if (viewport.disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Item animation is disposed.' : joltErrorCode("J0UUEI3"));
            if (key === undefined) {
                keys.clear();
                objects = new WeakSet();
            }
            else if (typeof key === 'object')
                objects.delete(key);
            else
                keys.delete(key);
            for (const row of rows)
                if (key === undefined || row.key === key)
                    row.token = {};
            viewport.reconcile(rows.map((row) => row.target), rows.map((row) => row.token));
        },
        refresh: () => viewport.refresh(),
        suspend: () => viewport.suspend(),
        resume: () => viewport.resume(),
        dispose: () => viewport.dispose(),
    };
    return controller;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=items.js.map