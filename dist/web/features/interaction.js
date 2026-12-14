import { createInteractionGraph, } from '../interaction-graph.js';
import { interactionHost } from './hosts.js';
import { motionValue } from './motion-value.js';
import { bind } from './values.js';
export function interaction(runtime, document, name, elements, options = {}) {
    runtime.assert();
    runtime.targets([...new Set(Object.values(elements ?? {}))]);
    return createInteractionGraph(document, name, elements, options, {
        ...interactionHost(runtime),
        motionValue: motionValue.bind(undefined, runtime),
        bind: bind.bind(undefined, runtime),
    });
}
//# sourceMappingURL=interaction.js.map