import { createListChanges, } from '../core/list-changes.js';
import { captureDOMExit } from './layout-exit.js';
export function createWebListChanges(container, options, host) {
    const adapter = options.adapter, scroll = options.scroll ?? container, document = container.ownerDocument, view = document.defaultView;
    if (!adapter ||
        typeof adapter.items !== 'function' ||
        typeof adapter.render !== 'function' ||
        typeof adapter.rows !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Web listChanges needs an explicit items/render/rows adapter.' : joltErrorCode("JAC5SIY"));
    if (adapter.virtualized && (!adapter.anchor || !adapter.observeRecycling))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A virtualizer adapter must implement anchor restoration and recycling notifications.' : joltErrorCode("JVQMKES"));
    if (scroll.ownerDocument !== document)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'List viewport must belong to the same document.' : joltErrorCode("J9DU25K"));
    const horizontal = options.axis === 'x';
    function visible(rect, viewport) {
        return (rect.height > 0 &&
            rect.width > 0 &&
            rect.bottom > viewport.top &&
            rect.top < viewport.bottom &&
            rect.right > viewport.left &&
            rect.left < viewport.right);
    }
    const rows = () => {
        const rows = [...adapter.rows()];
        if (new Set(rows.map((row) => row.target)).size !== rows.length ||
            new Set(rows.map((row) => row.key)).size !== rows.length)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'List adapter rows need distinct targets and keys.' : joltErrorCode("JB0NMXU"));
        for (const row of rows)
            if (!(row.target instanceof view.HTMLElement) || !container.contains(row.target))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'List rows must be descendants of the container.' : joltErrorCode("JVJALRL"));
        return rows;
    };
    rows();
    return createListChanges(options, {
        items: () => adapter.items(),
        render: (items) => {
            const focused = document.activeElement;
            const previous = focused instanceof view.HTMLElement
                ? rows().find((row) => row.target.contains(focused))
                : undefined;
            adapter.render(items);
            // Moving a retained DOM node can clear browser focus even though its key survives.
            if (previous &&
                focused instanceof view.HTMLElement &&
                focused.isConnected &&
                (document.activeElement === document.body ||
                    document.activeElement === focused) &&
                rows().some((row) => row.key === previous.key && row.target.contains(focused)))
                focused.focus({ preventScroll: true });
        },
        reduced: host.reduced,
        rows: () => {
            const viewport = scroll.getBoundingClientRect();
            return rows().flatMap((row) => {
                const rect = row.target.getBoundingClientRect();
                return visible(rect, viewport) ? [{ ...row, x: rect.left, y: rect.top }] : [];
            });
        },
        layout(callback) {
            const task = { read: callback };
            host.scheduler.add(task);
            return () => host.scheduler.remove(task);
        },
        anchor: adapter.anchor
            ? (keys) => adapter.anchor(keys)
            : (keys) => {
                const viewport = scroll.getBoundingClientRect();
                const edge = horizontal ? 'left' : 'top';
                const anchors = rows().flatMap((row) => {
                    const rect = row.target.getBoundingClientRect();
                    return visible(rect, viewport) ? [{ key: row.key, offset: rect[edge] }] : [];
                });
                const first = anchors[0];
                if (!first)
                    return () => { };
                const index = keys.indexOf(first.key);
                return (next) => {
                    const after = new Map(rows().map((row) => [row.key, row.target]));
                    const anchor = anchors.find((row) => after.has(row.key)) ?? first;
                    const destination = after.get(anchor.key) ?? after.get(next[Math.min(index, next.length - 1)]);
                    if (destination)
                        scroll[horizontal ? 'scrollLeft' : 'scrollTop'] +=
                            destination.getBoundingClientRect()[edge] - anchor.offset;
                };
            },
        capture(target, budget) {
            const copy = captureDOMExit(target, budget);
            return copy
                ? {
                    pixels: copy.pixels,
                    play: (pose) => host.exit(copy.element, pose),
                    dispose() {
                        host.release(copy.element);
                        copy.dispose();
                    },
                }
                : undefined;
        },
        move: host.animate,
        observe(events) {
            const unobserveRecycling = adapter.observeRecycling?.(events.recycle);
            let identities = new Map(rows().map((row) => [row.target, row.key]));
            const observer = new view.MutationObserver(() => {
                if (!container.isConnected) {
                    events.dispose();
                    return;
                }
                const next = new Map(rows().map((row) => [row.target, row.key]));
                for (const [target, key] of identities)
                    if (next.get(target) !== key)
                        events.recycle(target);
                identities = next;
            });
            observer.observe(document.documentElement, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['data-key'],
            });
            const hidden = () => {
                if (document.hidden)
                    events.stop();
            }, resize = () => events.stop(), preference = host.preference(() => {
                if (host.reduced())
                    events.stop();
            });
            document.addEventListener('visibilitychange', hidden);
            view.addEventListener('resize', resize);
            return () => {
                unobserveRecycling?.();
                observer.disconnect();
                identities.clear();
                document.removeEventListener('visibilitychange', hidden);
                view.removeEventListener('resize', resize);
                preference();
                host.forget();
            };
        },
    });
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=list-changes.js.map