import { call, use } from '../engine.js';
import { renderActivity as renderActivityInRenderActivity } from '../features/render-activity.js';
export function renderActivity(motion, ...args) {
    return use(motion, (runtime) => call(renderActivityInRenderActivity, runtime, args), true);
}
//# sourceMappingURL=render-activity.js.map