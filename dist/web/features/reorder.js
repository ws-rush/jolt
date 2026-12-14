import { createReorder } from '../reorder.js';
import { interactionHost } from './hosts.js';
import { animateLayout } from './layout.js';
import { motionValue } from './motion-value.js';
import { bindInLayer } from './values.js';
export function reorder(runtime, container, options) {
    runtime.assert();
    runtime.targets(container);
    if (runtime.reorderInputs.has(container) &&
        !runtime.reorderInputs.get(container).disposed)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'The list already has reorder input.' : joltErrorCode("JAHHG3N"));
    const handle = createReorder(container, options, {
        ...interactionHost(runtime),
        animateLayout: animateLayout.bind(undefined, runtime),
        bindLayer: bindInLayer.bind(undefined, runtime),
        motionValue: motionValue.bind(undefined, runtime),
    });
    runtime.reorderInputs.set(container, handle);
    return handle;
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=reorder.js.map