import { scrollLinked } from './functions/scroll-linked.js';
import { createWebRuntime } from './public.js';
const runtimes = new WeakMap();
/** Links compiled scroll motion with the runtime where scroll timelines are missing. */
export function link(compiled, ...args) {
    let runtime = runtimes.get(compiled);
    if (!runtime) {
        runtime = createWebRuntime(compiled.document, compiled.options);
        runtimes.set(compiled, runtime);
    }
    const [source, target, frames, options] = args;
    return scrollLinked(runtime, source, target, frames, options);
}
//# sourceMappingURL=compiled-scroll.js.map