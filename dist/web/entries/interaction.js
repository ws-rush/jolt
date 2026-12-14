import { call, use } from '../engine.js';
import { interaction as interactionInFeature } from '../features/interaction.js';
export function interaction(motion, ...args) {
    return use(motion, (runtime) => call(interactionInFeature, runtime, args));
}
//# sourceMappingURL=interaction.js.map