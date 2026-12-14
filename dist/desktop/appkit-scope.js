import { watchWindow } from './appkit-clock.js';
import { group } from './region.js';
export function motionScope(view) {
    const resources = new Map();
    let visible = true, paused = false, disposed = false;
    function update() {
        for (const [resource, release] of resources) {
            if (visible && !paused) {
                release?.();
                resources.set(resource, undefined);
            }
            else if (!release && resource.holdActivity)
                resources.set(resource, resource.holdActivity());
        }
    }
    const off = view
        ? watchWindow(view, (next) => {
            visible = next;
            update();
        })
        : undefined;
    return {
        own(resource) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Motion scope was disposed.' : joltErrorCode("JUIB0YP"));
            if (!resources.has(resource)) {
                resources.set(resource, undefined);
                update();
            }
            return resource;
        },
        suspend() {
            paused = true;
            update();
        },
        resume() {
            paused = false;
            update();
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            off?.();
            for (const resource of resources.keys())
                resource.dispose();
            resources.clear();
        },
    };
}
export function motionStates(states) {
    let active, disposed = false;
    return {
        set(name) {
            if (disposed || !Object.hasOwn(states, name))
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Unknown or disposed AppKit motion state.' : joltErrorCode("JZMT88T"));
            const next = states[name], handles = [];
            try {
                for (const step of next)
                    handles.push(step.owner.animate(step.values, step.transition));
            }
            catch (error) {
                for (const handle of handles)
                    handle.stop();
                throw error;
            }
            active?.stop();
            active = group(handles);
            return active;
        },
        dispose() {
            disposed = true;
            active?.stop();
        },
    };
}
import { createMotionBehaviors, } from '../core/motion-behaviors.js';
export function motionBehaviors(view, definitions, options = {}) {
    let visible = true;
    return createMotionBehaviors(definitions, options, {
        scope: () => motionScope(view),
        hidden: () => !visible,
        visibility: (notify) => watchWindow(view, (next) => {
            visible = next;
            notify();
        }),
    });
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=appkit-scope.js.map