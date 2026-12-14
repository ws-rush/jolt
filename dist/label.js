const callbacks = new WeakMap();
let Delegate;
const styleEvents = [
    'fontInternalChange',
    'colorChange',
    'textAlignmentChange',
    'textDecorationChange',
    'textTransformChange',
    'letterSpacingChange',
    'lineHeightChange',
    'textShadowChange',
    'textStrokeChange',
    'whiteSpaceChange',
    'textOverflowChange',
    'maxLinesChange',
    'paddingLeftChange',
    'paddingRightChange',
    'paddingTopChange',
    'paddingBottomChange',
    'visibilityChange',
    'directionChange',
    'borderLeftWidthChange',
    'borderRightWidthChange',
    'borderTopWidthChange',
    'borderBottomWidthChange',
];
/** Reports text, formatted text and style changes of a Label until the returned function is called. */
export function watchLabel(view, onChange) {
    const formatted = view.formattedText;
    view.on('textChange', onChange);
    view.on('formattedTextChange', onChange);
    formatted?.on('propertyChange', onChange);
    for (const event of styleEvents)
        view.style.on(event, onChange);
    return () => {
        view.off('textChange', onChange);
        view.off('formattedTextChange', onChange);
        formatted?.off('propertyChange', onChange);
        for (const event of styleEvents)
            view.style.off(event, onChange);
    };
}
/** A CAAnimationDelegate that reports when its animation stops. Release it with `forgetCompletion`. */
export function completion(callback) {
    if (!Delegate) {
        Delegate = NSObject.extend({
            animationDidStopFinished(_animation, finished) {
                callbacks.get(this)?.(finished);
            },
        }, { protocols: [CAAnimationDelegate], name: 'JoltLabelAnimationDelegate' });
    }
    const delegate = Delegate.new();
    callbacks.set(delegate, callback);
    return delegate;
}
export function forgetCompletion(delegate) {
    callbacks.delete(delegate);
}
//# sourceMappingURL=label.js.map