import { contextOf } from './context.js';
import { composePrepared, } from '../core/sequence.js';
import { sequenceSteps } from './sequence-steps.js';
/**
 * Play steps one after another, or at the positions they name. Runs on the core
 * until a feature attaches the full engine; a scope adopts the sequence.
 */
export function sequence(motion, steps) {
    const { host, adopt } = contextOf(motion);
    const create = () => {
        if (host.engine)
            return host.engine.sequence(steps);
        const core = host.core;
        core.assert();
        const view = core.document.defaultView;
        const prepared = sequenceSteps(steps, false, (target, animation, options) => {
            core.check(target, animation, options);
            return () => core.runtime.animate(target, animation, options);
        });
        return composePrepared(prepared, false, {
            driver: {
                now: core.player.now,
                after(ms, callback) {
                    const id = view.setTimeout(callback, ms);
                    return () => view.clearTimeout(id);
                },
            },
            slowdown: 1 / core.settings.timeScale,
            cancelled: core.disposed,
        });
    };
    return adopt ? adopt(create, false) : create();
}
//# sourceMappingURL=sequence.js.map