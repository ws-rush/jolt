import { motionValue } from './motion-value.js';
import { bindInLayer } from './values.js';
import { createPhysicsWorld, } from '../physics.js';
import { platformHost } from './hosts.js';
export function physicsWorld(runtime, container, bodies, options = {}) {
    runtime.assert();
    return createPhysicsWorld(container, bodies, options, {
        ...platformHost(runtime),
        bindLayer: bindInLayer.bind(undefined, runtime),
        motionValue: motionValue.bind(undefined, runtime),
    });
}
//# sourceMappingURL=physics.js.map