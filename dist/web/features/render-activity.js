import { createRenderActivity, } from '../../core/render-activity.js';
import { interactionHost } from './hosts.js';
export function renderActivity(runtime, adapter) {
    if (runtime.disposed)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Web runtime is disposed.' : joltErrorCode("JO6MOTO"));
    const activity = createRenderActivity(adapter, {
        hidden: () => runtime.document.hidden,
        visibility: (callback) => {
            runtime.groupVisibility.add(callback);
            return () => {
                runtime.groupVisibility.delete(callback);
            };
        },
        error: (error) => interactionHost(runtime).error(error),
        disposed: () => {
            runtime.renderActivities.delete(activity);
        },
    });
    runtime.renderActivities.add(activity);
    return activity;
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=render-activity.js.map