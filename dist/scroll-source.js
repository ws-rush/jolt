import { isIOS } from '@nativescript/core';
import { nativeLiveNode } from './live-spring-driver.js';
let override;
export function setScrollSourceDriver(driver) {
    override = driver;
}
export function nativeScrollAvailable() {
    return (!!override ||
        (isIOS
            ? typeof JoltScrollSource !== 'undefined'
            : typeof org !== 'undefined' &&
                typeof org.rafaelaugusto?.jolt?.ScrollSource === 'function'));
}
export const createNativeScrollSource = (view, node, axis, rowHeight, changed) => {
    if (override)
        return override(view, node, axis, rowHeight, changed);
    const native = isIOS
        ? JoltScrollSource.attachNodeHorizontalChanged(view.nativeViewProtected, nativeLiveNode(node), axis === 'x', changed)
        : new org.rafaelaugusto.jolt.ScrollSource(view.nativeViewProtected, nativeLiveNode(node), axis === 'x', rowHeight, new org.rafaelaugusto.jolt.ScrollSource.Listener({ changed }));
    return {
        enabled: (value) => native.setEnabled(value),
        observe: (value) => native.setObserving(value),
        refresh: () => native.refresh(),
        profile: (value) => native.setProfiling?.(value),
        snapshot: () => JSON.parse(native.snapshot()),
        dispose: () => native.dispose(),
    };
};
//# sourceMappingURL=scroll-source.js.map