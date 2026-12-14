import { validateSnaps, } from '../core/sheet-geometry.js';
import { effectOptions, effectTarget } from './effect.js';
import { bounded } from './surface-effect.js';
const optionNames = [
    'host',
    'handle',
    'snap',
    'scrollView',
    'content',
    'backdrop',
    'backdropOpacity',
    'keyboard',
    'dismissible',
    'safeArea',
    'returnFocus',
    'spring',
    'label',
    'accessibility',
    'execution',
    'onChange',
    'onDismiss',
];
/** Validation and settings shared by the gesture and scroll executions. */
export function sheetSetup(panel, options, host) {
    const view = effectTarget(panel, host);
    effectOptions(options, optionNames);
    effectTarget(options.host, host);
    effectTarget(options.handle, host);
    if (panel.parentElement !== options.host ||
        !panel.contains(options.handle) ||
        panel === options.handle)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A sheet needs a direct host parent and a separate handle inside its panel.' : joltErrorCode("JD2RVRX"));
    if (view.getComputedStyle(options.host).position === 'static')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Position the sheet host before creating a sheet.' : joltErrorCode("J91SNBO"));
    for (const target of [options.content, options.scrollView])
        if (target) {
            effectTarget(target, host);
            if (!panel.contains(target) || panel === target)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Sheet content and scrolling belong inside the panel.' : joltErrorCode("JPADSUN"));
        }
    if (options.backdrop) {
        effectTarget(options.backdrop, host);
        if (options.backdrop.parentElement !== options.host || options.backdrop === panel)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'The backdrop must be a sibling of the sheet.' : joltErrorCode("J7W1I58"));
    }
    if (options.keyboard !== undefined && !['follow', 'none'].includes(options.keyboard))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown keyboard policy.' : joltErrorCode("JTB6MPE"));
    if (options.execution !== undefined &&
        !['auto', 'scroll', 'gestures'].includes(options.execution))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown sheet execution.' : joltErrorCode("JHSBH9U"));
    if (options.dismissible !== undefined && typeof options.dismissible !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'dismissible must be boolean.' : joltErrorCode("JWBOB19"));
    for (const callback of [options.onChange, options.onDismiss])
        if (callback !== undefined && typeof callback !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Sheet callbacks must be functions.' : joltErrorCode("J8BJ5TR"));
    const labels = options.accessibility;
    if (labels !== undefined) {
        effectOptions(labels, ['label', 'value']);
        if (labels.label !== undefined && typeof labels.label !== 'string')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'accessibility.label must be a string.' : joltErrorCode("JDQ7WXV"));
        if (labels.value !== undefined && typeof labels.value !== 'function')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'accessibility.value must be a function.' : joltErrorCode("JGZX3OZ"));
    }
    validateSnaps(options.snap);
    const opacity = bounded(options.backdropOpacity ?? 0.4, 'backdropOpacity', 0, 1);
    if (options.safeArea)
        effectOptions(options.safeArea, ['top', 'bottom']);
    const safeTop = bounded(options.safeArea?.top ?? 0, 'safeArea.top', 0, 10000), safeBottom = bounded(options.safeArea?.bottom ?? 0, 'safeArea.bottom', 0, 10000);
    return {
        view,
        snaps: [...options.snap],
        opacity,
        safeTop,
        safeBottom,
        labels,
        label: labels?.label ?? options.label ?? 'Sheet height',
    };
}
/** Spoken handle value for the selected stop, cached until the stop changes. */
export function sheetValueText(labels, error) {
    let spoken;
    return {
        reset: () => (spoken = undefined),
        text(point) {
            if (!spoken || spoken.point !== point) {
                let text = point === null ? 'Closed' : String(point);
                if (labels?.value)
                    try {
                        const custom = labels.value(point);
                        text = typeof custom === 'string' ? custom : undefined;
                    }
                    catch (failure) {
                        error(failure);
                    }
                spoken = { point, text };
            }
            return spoken.text;
        },
    };
}
/** Arrow keys, Home, End and Escape on the handle. */
export function sheetKey(event, actions) {
    if (event.key === 'ArrowUp')
        actions.expand('accessibility');
    else if (event.key === 'ArrowDown')
        actions.collapse('accessibility');
    else if (event.key === 'Home')
        actions.first();
    else if (event.key === 'End')
        actions.last();
    else if (event.key === 'Escape')
        actions.dismiss('back');
    else
        return;
    event.preventDefault();
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=sheet-setup.js.map