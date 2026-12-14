import { isIOS } from '@nativescript/core';
let override;
export function setDrawingFactory(factory) {
    override = factory;
}
export function createDrawing(view) {
    if (override)
        return override(view);
    if (isIOS) {
        if (typeof JoltBatchDrawing === 'undefined')
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the iOS app to install drawing surfaces.' : joltErrorCode("JS2FMLP"));
        const layer = JoltBatchDrawing.attach(view.nativeViewProtected);
        return {
            apply(program) {
                if (!layer.apply(program))
                    throw new Error(layer.lastError);
            },
            resize: () => layer.resize(),
            dispose: () => layer.dispose(),
        };
    }
    const native = view.nativeViewProtected;
    const layer = new org.rafaelaugusto.jolt.BatchDrawing();
    native.getOverlay().add(layer);
    return {
        compact: true,
        apply(program, points = []) {
            const values = Array.create('float', points.length);
            points.forEach((value, index) => {
                values[index] = value;
            });
            layer.apply(program, values);
        },
        resize() {
            layer.setBounds(0, 0, native.getWidth(), native.getHeight());
            // A painter created on resume has not participated in layout. Drawable's
            // setBounds invalidates its old (empty) bounds, so request the first frame.
            layer.invalidateSelf();
        },
        dispose() {
            native.getOverlay().remove(layer);
            layer.dispose();
        },
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=drawing-native.js.map