import { nativeGestureEndpoints } from './gesture-relations-native.js';
import { isIOS } from '@nativescript/core';
import { layout } from '@nativescript/core/utils/layout-helper';
export function createZoomDriver(image, viewport, options, dismiss, settled) {
    const { minimum, maximum, doubleTap, reduced, backdrop, chrome } = options;
    if (isIOS) {
        const native = JoltPhotoZoom.attachImageViewportMinimumMaximumDoubleTapDismissReducedBackdropChromeOnDismissOnSettled(image.nativeViewProtected, viewport.nativeViewProtected, minimum, maximum, doubleTap, options.dismiss, reduced, backdrop?.nativeViewProtected ?? null, chrome?.nativeViewProtected ?? null, dismiss, settled);
        const peers = nativeGestureEndpoints((kind) => native.recognizer(kind));
        return {
            endpoint: peers.endpoint,
            native,
            get state() {
                return {
                    x: native.x,
                    y: native.y,
                    scale: native.scale,
                    progress: native.dismissProgress,
                    pending: native.dismissPending,
                };
            },
            zoom: (s, x, y, a) => native.zoomFocusXFocusYAnimated(s, x, y, a),
            reset: (a) => native.reset(a),
            requestDismiss: () => native.requestDismiss(),
            setReduced: (r) => native.setReduced(r),
            setActive: (a) => native.setActive(a),
            layout: () => native.layout(),
            stop: () => {
                peers.dispose();
                native.stop();
            },
        };
    }
    const density = layout.getDisplayDensity();
    const source = image.imageSource;
    const angle = Math.abs((source.rotationAngle ?? 0) % 180);
    const swapped = angle > 45 && angle < 135;
    const native = new org.rafaelaugusto.jolt.PhotoZoom(image.nativeViewProtected, viewport.nativeViewProtected, swapped ? source.height : source.width, swapped ? source.width : source.height, minimum, maximum, doubleTap, options.dismiss, reduced, backdrop?.nativeViewProtected ?? null, chrome?.nativeViewProtected ?? null, viewport
        .touchListener ?? null, image
        .touchListener ?? null, new org.rafaelaugusto.jolt.PhotoZoom.Listener({
        onDismiss: dismiss,
        onSettled: settled,
    }));
    const peers = nativeGestureEndpoints((kind) => native.recognizer(kind));
    return {
        endpoint: peers.endpoint,
        native,
        get state() {
            return {
                x: native.getX(),
                y: native.getY(),
                scale: native.getScale(),
                progress: native.getDismissProgress(),
                pending: native.isDismissPending(),
            };
        },
        zoom: (s, x, y, a) => native.zoom(s, x * density, y * density, a),
        reset: (a) => native.reset(a),
        requestDismiss: () => native.requestDismiss(),
        setReduced: (r) => native.setReduced(r),
        setActive: (a) => native.setActive(a),
        layout: () => { },
        stop: () => {
            peers.dispose();
            native.stop();
        },
    };
}
//# sourceMappingURL=zoom-native.js.map