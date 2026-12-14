import { ProgressNode } from '../progress.js';
import { valueHandle } from './values.js';
export function playbackProgress(runtime, animation) {
    runtime.assert();
    if (!runtime.playbacks.has(animation))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected a playback handle from this runtime.' : joltErrorCode("JO5S5FN"));
    const node = new ProgressNode(animation, runtime.scheduler, runtime.report, () => runtime.values.delete(node));
    return valueHandle(runtime, node, node.readableHandle());
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=progress.js.map