import { ScrollValueNode, ScrollLinkedNode, nativeScrollBinding, } from '../scroll.js';
export const scrollSystem = {
    binding: nativeScrollBinding,
    linked: (source) => source instanceof ScrollLinkedNode,
};
export function scrollNode(runtime, source, axis = 'y') {
    runtime.scrollOps ??= scrollSystem;
    const node = new ScrollValueNode(runtime.document, source, axis, runtime.scheduler, runtime.report, () => {
        runtime.values.delete(node);
        runtime.scrollSources.delete(node);
        runtime.observe();
    });
    runtime.scrollSources.add(node);
    runtime.values.add(node);
    runtime.observe();
    return node;
}
const sources = new WeakMap();
function sourcesOf(core) {
    let set = sources.get(core);
    if (!set) {
        const created = (set = new Set());
        sources.set(core, created);
        (core.moves ??= new Set()).add((engine) => {
            for (const node of created)
                engine.scrollSources.add(node);
            created.clear();
            engine.observe();
        });
    }
    return set;
}
/** A scroll offset value on the core, or on the engine once a feature brought it in. */
export function scrollSource(values, host, source, axis = 'y') {
    if (host.engine)
        return scrollNode(host.engine, source, axis);
    const core = host.core;
    core.scrollOps ??= scrollSystem;
    const { share } = values;
    const created = sourcesOf(core);
    const node = new ScrollValueNode(core.document, source, axis, share.scheduler, values.report, () => {
        share.values.delete(node);
        created.delete(node);
        if (host.engine) {
            host.engine.scrollSources.delete(node);
            host.engine.observe();
        }
    });
    created.add(node);
    share.values.add(node);
    return node;
}
//# sourceMappingURL=scroll.js.map