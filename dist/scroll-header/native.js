import { isIOS } from '@nativescript/core';
import { liveValueInput } from '../motion-value.js';
import { nativeLiveNode } from '../live-spring-driver.js';
const ringColor = 0xff193d34;
const discColor = 0xfff4f0e7;
export function announce(view, text) {
    if (isIOS)
        UIAccessibilityPostNotification(UIAccessibilityAnnouncementNotification, text);
    else
        view.nativeViewProtected?.announceForAccessibility(text);
}
export function createScrollHeaderDriver(list, value, views, geometry, reduced, onState, refresh = { enabled: false, threshold: 80 }) {
    const input = liveValueInput(value), node = nativeLiveNode(input.node);
    const changed = () => {
        input.changed();
        onState();
    };
    const settings = () => JSON.stringify({
        ...geometry,
        reduced,
        refresh: refresh.enabled,
        refreshThreshold: refresh.threshold,
        refreshIndicator: refresh.indicator !== false,
        refreshColor: refresh.color ?? ringColor,
        refreshBackground: refresh.background ?? discColor,
    });
    if (isIOS) {
        if (typeof JoltScrollHeader === 'undefined')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use scrollHeader().' : joltErrorCode("JA8A29Y"));
        const native = JoltScrollHeader.attachNodeHeaderTitleToolbarTitleToolbarDiagnosticOptionsOnState(list.ios, node, views.header.nativeViewProtected, views.title.nativeViewProtected, views.toolbarTitle.nativeViewProtected, views.toolbar.nativeViewProtected, views.diagnostic?.nativeViewProtected ?? null, settings(), changed);
        return {
            snapshot: () => JSON.parse(native.snapshot()),
            configure: (next, motion) => {
                geometry = next;
                reduced = motion;
                native.configure(settings());
            },
            scroll: (offset, animated) => native.scrollAnimated(offset, animated),
            enabled: (value) => native.setEnabled(value),
            refreshing: (value) => native.setRefreshing(value),
            indicator: (next) => {
                refresh = { ...refresh, ...next };
                native.setIndicatorVisibleColorBackground(refresh.indicator !== false, refresh.color ?? ringColor, refresh.background ?? discColor);
            },
            rows: (views) => native.setRows(NSArray.arrayWithArray(views.map((view) => view.nativeViewProtected))),
            dispose: () => native.dispose(),
        };
    }
    const Native = org.rafaelaugusto.jolt.ScrollHeader;
    if (typeof Native !== 'function')
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use scrollHeader().' : joltErrorCode("JA8A29Y"));
    const native = new Native(list.android, node, views.header.nativeViewProtected, views.title.nativeViewProtected, views.toolbarTitle.nativeViewProtected, views.toolbar.nativeViewProtected, views.diagnostic?.nativeViewProtected ?? null, settings(), new org.rafaelaugusto.jolt.ScrollHeader.Listener({ changed }));
    return {
        snapshot: () => JSON.parse(native.snapshot()),
        configure: (next, motion) => {
            geometry = next;
            reduced = motion;
            native.configure(settings());
        },
        scroll: (offset, animated) => native.scroll(offset, animated),
        enabled: (value) => native.setEnabled(value),
        refreshing: (value) => native.setRefreshing(value),
        indicator: (next) => {
            refresh = { ...refresh, ...next };
            native.setIndicator(refresh.indicator !== false, (refresh.color ?? ringColor) | 0, (refresh.background ?? discColor) | 0);
        },
        rows: (views) => {
            const rows = Array.create('android.view.View', views.length);
            views.forEach((view, index) => {
                rows[index] = view.nativeViewProtected;
            });
            native.setRows(rows);
        },
        dispose: () => native.dispose(),
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=native.js.map