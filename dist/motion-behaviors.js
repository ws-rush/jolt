import { Application } from '@nativescript/core';
import { motionScope } from './motion-scope.js';
import { createMotionBehaviors } from './core/motion-behaviors.js';
/** One exclusive interaction lane, backed by native scopes and app lifecycle. */
export function motionBehaviors(definitions, options = {}) {
    let background = Application.suspended;
    return createMotionBehaviors(definitions, options, {
        scope: motionScope,
        hidden: () => background,
        visibility(callback) {
            const suspend = () => {
                background = true;
                callback();
            };
            const resume = () => {
                background = false;
                callback();
            };
            Application.on(Application.suspendEvent, suspend);
            Application.on(Application.resumeEvent, resume);
            return () => {
                Application.off(Application.suspendEvent, suspend);
                Application.off(Application.resumeEvent, resume);
            };
        },
    });
}
//# sourceMappingURL=motion-behaviors.js.map