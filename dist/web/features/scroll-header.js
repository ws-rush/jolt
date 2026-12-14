import { createScrollHeader } from '../scroll-header.js';
import { gestures } from './gestures.js';
import { interactionHost } from './hosts.js';
import { scrollValue } from './scroll-value.js';
import { motionValue } from './motion-value.js';
import { bindInLayer } from './values.js';
export function scrollHeader(runtime, source, options) {
    runtime.assert();
    runtime.targets(source);
    if (runtime.headerInputs.has(source) && !runtime.headerInputs.get(source).disposed)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'The scroll source already has a header controller.' : joltErrorCode("JAJTBQO"));
    const handle = createScrollHeader(source, options, {
        ...interactionHost(runtime),
        bindLayer: bindInLayer.bind(undefined, runtime),
        gestures: gestures.bind(undefined, runtime),
        motionValue: motionValue.bind(undefined, runtime),
        scrollValue: scrollValue.bind(undefined, runtime),
    });
    runtime.headerInputs.set(source, handle);
    return handle;
}
import { errorCode as joltErrorCode } from '../../core/error-code.js'
//# sourceMappingURL=scroll-header.js.map