import { createWebRuntime, } from '../public.js';
import { observeConnection } from './attachment.js';
import { viewportEnter } from '../entries/scroll.js';
/** Create per application (including each SSR request), then register on plain HTML.
 * Mounted does not imply in-document: Nuxt/Suspense can mount in a detached tree. */
export function createViewportEnterDirective(options = {}) {
    const contexts = new Map();
    const records = new WeakMap();
    function mount(element, value) {
        records.get(element)?.dispose();
        const document = element.ownerDocument;
        let context = contexts.get(document);
        if (!context) {
            context = {
                runtime: options.runtime ?? createWebRuntime(document, options.config),
                users: 0,
            };
            contexts.set(document, context);
        }
        const runtime = context.runtime;
        const lifetime = runtime.scope();
        context.users++;
        let setup, disposed = false, current = value;
        let entrance, completed = false;
        const clear = () => {
            completed ||= !!entrance?.completed;
            setup?.dispose();
            setup = undefined;
            entrance = undefined;
        };
        const start = (connected) => {
            clear();
            if (!connected || disposed || lifetime.disposed)
                return;
            if (completed && (current?.once ?? options.viewport?.once ?? true))
                return;
            setup = lifetime.scope();
            try {
                entrance = viewportEnter(setup, element, { ...options.viewport, ...current });
            }
            catch (error) {
                lifetime.dispose();
                throw error;
            }
        };
        const attachment = observeConnection(element, start);
        const record = {
            update(next) {
                if (disposed || next === current)
                    return;
                clear();
                completed = false;
                current = next;
                start(element.isConnected && element.ownerDocument === document);
            },
            dispose() {
                lifetime.dispose();
            },
        };
        records.set(element, record);
        lifetime.add(() => {
            if (disposed)
                return;
            disposed = true;
            attachment.dispose();
            clear();
            records.delete(element);
            if (!options.runtime)
                runtime.release(element);
            context.users--;
            if (!context.users) {
                contexts.delete(document);
                if (!options.runtime)
                    runtime.dispose();
            }
        });
    }
    return {
        mounted: (el, binding) => mount(el, binding.value),
        updated: (el, binding) => records.get(el)?.update(binding.value),
        beforeUnmount: (el) => records.get(el)?.dispose(),
        // SSR deliberately emits no hidden style or runtime side effect.
        getSSRProps: () => ({}),
    };
}
//# sourceMappingURL=viewport-directive.js.map