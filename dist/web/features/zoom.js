import { gestures } from './gestures.js';
import { motionValue } from './motion-value.js';
import { bindInLayer } from './values.js';
import { createZoomable } from '../zoomable.js';
import { interactionHost } from './hosts.js';
export function zoomable(runtime, image, options = {}) {
    runtime.assert();
    runtime.targets(image);
    if (runtime.zoomInputs.has(image) && !runtime.zoomInputs.get(image).disposed)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'The image already has zoom input.' : joltErrorCode("J3MM31Q"));
    const handle = createZoomable(image, options, {
        ...interactionHost(runtime),
        bindLayer: bindInLayer.bind(undefined, runtime),
        gestures: gestures.bind(undefined, runtime),
        motionValue: motionValue.bind(undefined, runtime),
    });
    runtime.zoomInputs.set(image, handle);
    return handle;
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=zoom.js.map