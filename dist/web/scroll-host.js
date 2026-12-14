import { contextOf } from './context.js';
/** Create through the core, or through the engine once a feature attached it. */
export function scrollFeature(motion, create) {
    const { host, adopt } = contextOf(motion);
    const make = () => {
        const core = host.core;
        const engine = host.engine;
        if (core)
            core.assert();
        else
            engine.assert();
        const runtime = core ? core.runtime : engine;
        const document = core ? core.document : engine.document;
        const view = document.defaultView;
        return create({
            document,
            view,
            reduced: () => runtime.reducedMotion(),
            onReduced: (listener) => runtime.onReducedMotion(listener),
            error: (error) => view.reportError(error),
            own(dispose) {
                if (core) {
                    core.cleanups.add(dispose);
                    return () => core.cleanups.delete(dispose);
                }
                const resource = { dispose };
                engine.propertyResources.add(resource);
                return () => engine.propertyResources.delete(resource);
            },
        });
    };
    return adopt ? adopt(make, false) : make();
}
export function callbackOf(host) {
    return (fn) => {
        try {
            fn();
        }
        catch (error) {
            host.error(error);
        }
    };
}
/** Inline styles written here, restored only while they still hold what was written. */
export class OwnedStyles {
    target;
    held = new Map();
    constructor(target) {
        this.target = target;
    }
    set(name, value) {
        const style = this.target.style;
        const entry = this.held.get(name) ?? {
            before: style.getPropertyValue(name),
            priority: style.getPropertyPriority(name),
            written: '',
        };
        this.held.set(name, entry);
        style.setProperty(name, value);
        entry.written = style.getPropertyValue(name);
    }
    restore() {
        const style = this.target.style;
        for (const [name, entry] of this.held) {
            if (style.getPropertyValue(name) !== entry.written)
                continue;
            if (entry.before)
                style.setProperty(name, entry.before, entry.priority);
            else
                style.removeProperty(name);
        }
        this.held.clear();
    }
}
//# sourceMappingURL=scroll-host.js.map