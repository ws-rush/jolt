/** Preserve Core's lazy scroll listener attach/detach without adding a JS scroll observer. */
export function retainScrollDelegate(scroll, refresh) {
    const host = scroll;
    const restore = [];
    for (const key of ['attachNative', 'detachNative', 'onLayout']) {
        const original = host[key];
        if (typeof original !== 'function')
            continue;
        const descriptor = Object.getOwnPropertyDescriptor(host, key);
        const wrapper = function (...args) {
            original.apply(this, args);
            refresh();
        };
        host[key] = wrapper;
        restore.push(() => {
            if (host[key] !== wrapper)
                return;
            if (descriptor)
                Object.defineProperty(host, key, descriptor);
            else
                delete host[key];
        });
    }
    return () => restore.forEach((action) => action());
}
//# sourceMappingURL=ios-scroll-delegate.js.map