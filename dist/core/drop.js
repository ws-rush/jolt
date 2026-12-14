export const MAX_DROP_PADDING = 1000;
export function dropPadding(padding) {
    const edges = padding === undefined || typeof padding === 'number'
        ? {
            top: padding ?? 0,
            right: padding ?? 0,
            bottom: padding ?? 0,
            left: padding ?? 0,
        }
        : padding && typeof padding === 'object' && !Array.isArray(padding)
            ? {
                top: padding.top ?? 0,
                right: padding.right ?? 0,
                bottom: padding.bottom ?? 0,
                left: padding.left ?? 0,
            }
            : undefined;
    if (!edges ||
        (typeof padding === 'object' &&
            Object.keys(padding).some((key) => !['top', 'right', 'bottom', 'left'].includes(key))) ||
        !Object.values(edges).every((value) => typeof value === 'number' &&
            Number.isFinite(value) &&
            value >= 0 &&
            value <= MAX_DROP_PADDING))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? `Drop padding must be finite and 0–${MAX_DROP_PADDING} on each top/right/bottom/left edge.` : joltErrorCode("J54PX09"));
    return edges;
}
/** Padding extends the target before either policy; an empty target never hits. */
export function dropHits(source, target, policy, padding) {
    const edges = dropPadding(padding);
    if (![source, target].every((r) => Object.values(r).every(Number.isFinite) && r.width > 0 && r.height > 0))
        return false;
    target = {
        x: target.x - edges.left,
        y: target.y - edges.top,
        width: target.width + edges.left + edges.right,
        height: target.height + edges.top + edges.bottom,
    };
    if (policy === 'overlap')
        return (Math.min(source.x + source.width, target.x + target.width) >
            Math.max(source.x, target.x) &&
            Math.min(source.y + source.height, target.y + target.height) >
                Math.max(source.y, target.y));
    const x = source.x + source.width / 2, y = source.y + source.height / 2;
    return (x >= target.x &&
        x <= target.x + target.width &&
        y >= target.y &&
        y <= target.y + target.height);
}
/** Shared selection/ownership policy; input and geometry belong to each adapter. */
export function createDropPolicy(source, options, host) {
    if (!options ||
        !Array.isArray(options.targets) ||
        !options.targets.length ||
        options.targets.length > 64)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Drop zones need 1–64 targets.' : joltErrorCode("JALWHI7"));
    const ids = new Set();
    const targets = options.targets
        .map((target) => {
        if (!target ||
            typeof target.id !== 'string' ||
            !/^[a-zA-Z][a-zA-Z0-9_.-]{0,63}$/.test(target.id) ||
            ids.has(target.id) ||
            !target.target ||
            target.target === source)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drop targets need unique stable IDs and a target distinct from the source.' : joltErrorCode("J3CP6HV"));
        if (target.priority !== undefined && !Number.isFinite(target.priority))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drop priority must be finite.' : joltErrorCode("JSA1WED"));
        if (target.accept !== undefined && typeof target.accept !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drop acceptance must be a synchronous function.' : joltErrorCode("J0BTW61"));
        const padding = dropPadding(target.padding);
        ids.add(target.id);
        return { ...target, padding };
    })
        .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    const policy = options.hitTest ?? 'center';
    if (!['center', 'overlap'].includes(policy))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown drop hit-test policy.' : joltErrorCode("J0W7IDA"));
    for (const callback of [
        options.onStart,
        options.onCancel,
        options.onMove,
        options.onEnter,
        options.onLeave,
        options.onDrop,
        options.onReject,
    ])
        if (callback !== undefined && typeof callback !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drop callbacks must be functions.' : joltErrorCode("J4ZMASJ"));
    let active = false, paused = false, disposed = false, generation = 0;
    let hovered, accepted;
    let effect;
    let anchor;
    const available = () => !disposed && !paused && host.enabled() && !!host.bounds(source);
    const event = (target, method = 'drag') => ({ id: target.id, source, target: target.target, method });
    const destroy = (value) => {
        if (typeof value === 'function')
            value();
        else if ('dispose' in value)
            value.dispose();
        else
            value.stop();
    };
    const stopEffect = () => {
        const previous = effect;
        effect = undefined;
        accepted = undefined;
        if (previous)
            destroy(previous);
    };
    const hover = (next) => {
        if (next === hovered)
            return;
        const previous = hovered, epoch = generation;
        hovered = next;
        if (previous)
            options.onLeave?.(event(previous));
        if (epoch === generation && next && hovered === next && available())
            options.onEnter?.(event(next));
    };
    const find = () => {
        if (!available())
            return undefined;
        const rect = host.bounds(source);
        return targets.find((target) => {
            const bounds = host.bounds(target.target);
            return !!bounds && dropHits(rect, bounds, policy, target.padding);
        });
    };
    // The layout center is the visual center without the drag translation.
    const layout = () => {
        const rect = host.translation && host.bounds(source);
        if (!rect)
            return undefined;
        const offset = host.translation();
        const point = {
            x: rect.x + rect.width / 2 - offset.x,
            y: rect.y + rect.height / 2 - offset.y,
        };
        return Number.isFinite(point.x) && Number.isFinite(point.y) ? point : undefined;
    };
    const reanchor = () => {
        const next = layout(), previous = anchor;
        if (!next)
            return;
        anchor = next;
        if (!previous)
            return;
        const x = next.x - previous.x, y = next.y - previous.y;
        if (Math.abs(x) > 0.01 || Math.abs(y) > 0.01)
            host.shift?.(-x, -y);
    };
    const cancel = () => {
        const wasActive = active;
        generation++;
        active = false;
        anchor = undefined;
        try {
            stopEffect();
        }
        finally {
            hover(undefined);
            if (wasActive)
                options.onCancel?.();
        }
    };
    const commit = (target, method) => {
        const epoch = generation;
        active = false;
        anchor = undefined;
        hover(undefined);
        if (epoch !== generation || !available())
            return false;
        if (!target || !host.bounds(target.target)) {
            options.onReject?.(undefined);
            return false;
        }
        const detail = event(target, method), allowed = target.accept?.(detail, host.bounds(source)) ?? true;
        if (typeof allowed !== 'boolean')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Drop acceptance must return a boolean, not a promise.' : joltErrorCode("JUCY2LA"));
        if (epoch !== generation || !available() || !host.bounds(target.target))
            return false;
        if (!allowed) {
            options.onReject?.(detail);
            return false;
        }
        // Detach the return animation before application effects claim the channels.
        host.cancelDrag();
        if (epoch !== generation || !available())
            return false;
        accepted = target;
        const resource = options.onDrop?.(detail);
        if (resource) {
            if (typeof resource !== 'function' &&
                (typeof resource !== 'object' ||
                    (typeof resource.dispose !== 'function' &&
                        typeof resource.stop !== 'function')))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A drop effect must return an owned stop/dispose resource.' : joltErrorCode("JQ6BRC5"));
            if (epoch !== generation || !available())
                destroy(resource);
            else {
                effect = resource;
                const finished = resource.finished;
                const release = () => {
                    if (effect !== resource)
                        return;
                    effect = undefined;
                    try {
                        destroy(resource);
                    }
                    catch (error) {
                        host.error?.(error);
                    }
                };
                if (finished && typeof finished.then === 'function')
                    void finished.then(release, release).catch((error) => {
                        try {
                            host.error?.(error);
                        }
                        catch {
                            /* An async cleanup cannot reject its completed effect. */
                        }
                    });
            }
        }
        return epoch === generation && available();
    };
    const guard = (action) => {
        try {
            return action();
        }
        catch (error) {
            try {
                cancel();
            }
            finally {
                host.cancelDrag();
            }
            throw error;
        }
    };
    const handle = {
        get hovered() {
            return hovered?.id;
        },
        get accepted() {
            return accepted?.id;
        },
        get dragging() {
            return active;
        },
        get paused() {
            return paused;
        },
        get disposed() {
            return disposed;
        },
        request(id) {
            if (!ids.has(id))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown drop target ID.' : joltErrorCode("J5XV8KA"));
            if (!available())
                return false;
            return guard(() => {
                cancel();
                host.cancelDrag();
                return commit(targets.find((target) => target.id === id), 'request');
            });
        },
        refresh() {
            guard(() => {
                if (!available() || (accepted && !host.bounds(accepted.target)))
                    cancel();
                else if (active) {
                    const epoch = generation;
                    reanchor();
                    if (epoch === generation && active)
                        hover(find());
                }
            });
        },
        cancel,
        pause() {
            if (!disposed && !paused) {
                paused = true;
                cancel();
            }
        },
        play() {
            if (!disposed)
                paused = false;
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            try {
                cancel();
            }
            finally {
                targets.length = 0;
            }
        },
    };
    return {
        handle,
        begin: () => guard(() => {
            cancel();
            if (available()) {
                active = true;
                anchor = layout();
                options.onStart?.();
            }
        }),
        move: () => guard(() => {
            if (!active)
                return;
            const epoch = generation;
            handle.refresh();
            if (!active || epoch !== generation || !available() || !options.onMove)
                return;
            const bounds = host.bounds(source);
            options.onMove({
                id: hovered?.id,
                source,
                bounds: {
                    x: bounds.x,
                    y: bounds.y,
                    width: bounds.width,
                    height: bounds.height,
                },
                method: 'drag',
            });
        }),
        release: () => guard(() => (active ? commit(find(), 'drag') : false)),
    };
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=drop.js.map