import { ReturnScope } from './return-signal.js';
import { Application, isIOS, } from '@nativescript/core';
import { getDriver } from '../driver/index.js';
import { find } from './targets.js';
export function validateReturnTarget(target) {
    if (!target)
        return;
    if (typeof target.key !== 'string' ||
        !target.key.trim() ||
        typeof target.resolve !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A return target needs a stable nonempty key and resolver.' : joltErrorCode("J3145D6"));
    const timeout = target.timeout ?? 1500;
    if (!Number.isFinite(timeout) || timeout <= 0 || timeout > 5000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Return target timeout must be positive and at most 5000 ms.' : joltErrorCode("JDY7QJG"));
    if (target.fallbackFocus !== undefined && typeof target.fallbackFocus !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'fallbackFocus must be a function.' : joltErrorCode("J41F8Q6"));
}
export function afterReturnLayout(view, signal) {
    return new Promise((resolve, reject) => {
        let detach, done = false;
        const finish = (error) => {
            if (done)
                return;
            done = true;
            detach?.();
            signal.removeEventListener('abort', abort);
            error ? reject(error) : resolve();
        };
        const abort = () => finish(new Error(process.env.NODE_ENV !== 'production' ? 'return-cancelled' : joltErrorCode("JPHOFZ5")));
        if (signal.aborted) {
            abort();
            return;
        }
        signal.addEventListener('abort', abort, { once: true });
        const driver = getDriver();
        if (!driver.afterLayout) {
            finish(new Error(process.env.NODE_ENV !== 'production' ? 'unsupported-layout' : joltErrorCode("JYMOZY5")));
            return;
        }
        try {
            detach = driver.afterLayout(view, () => finish());
            if (done)
                detach?.();
            else
                view.requestLayout();
        }
        catch (error) {
            finish(error instanceof Error ? error : new Error(String(error)));
        }
    }).then(() => {
        if (signal.aborted)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'return-cancelled' : joltErrorCode("JPHOFZ5"));
        // Core's measure/layout and UIKit's deferred table-cell realization are
        // separate boundaries. Flush the latter while JS-backed delegates can run,
        // including a deleted-item return where no scrollToIndex call will follow.
        if (isIOS)
            view.nativeViewProtected?.layoutIfNeeded?.();
    });
}
export async function resolveReturnTarget(target, tag, page, signal) {
    const scope = new ReturnScope();
    const abort = () => scope.abort();
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted)
        scope.abort();
    let timer;
    try {
        const stopped = new Promise((resolve) => {
            const end = () => resolve({ reason: 'target-cancelled' });
            scope.signal.addEventListener('abort', end, { once: true });
            if (scope.signal.aborted)
                end();
            timer = setTimeout(() => {
                resolve({ reason: 'target-timeout' });
                scope.abort();
            }, target.timeout ?? 1500);
        });
        const run = async () => {
            await afterReturnLayout(page, scope.signal);
            const view = await target.resolve({
                key: target.key,
                tag,
                page,
                signal: scope.signal,
            });
            if (scope.signal.aborted)
                return { reason: 'target-cancelled' };
            if (!view)
                return { reason: 'missing-target' };
            await afterReturnLayout(page, scope.signal);
            const matches = find(page, tag, true);
            if (matches.length !== 1)
                return { reason: matches.length ? 'duplicate-target' : 'missing-target' };
            if (matches[0] !== view || !view.isLoaded)
                return { reason: 'stale-target' };
            return { view };
        };
        return await Promise.race([
            run().catch(() => ({
                reason: scope.signal.aborted ? 'target-cancelled' : 'target-resolution-failed',
            })),
            stopped,
        ]);
    }
    finally {
        if (timer !== undefined)
            clearTimeout(timer);
        signal.removeEventListener('abort', abort);
        scope.abort();
    }
}
/** Resolve a Core ListView cell after scrolling by the current key, never a saved native view/index. */
export async function resolveListTarget(context, options) {
    const { list, indexOf, viewForKey } = options;
    let previous;
    for (let attempt = 0; attempt < 4 && !context.signal.aborted; attempt++) {
        const index = indexOf(context.key);
        if (!Number.isSafeInteger(index) || index < 0)
            return;
        list.scrollToIndex(index);
        await afterReturnLayout(list, context.signal);
        if (indexOf(context.key) !== index) {
            previous = undefined;
            continue;
        }
        const view = viewForKey(context.key);
        if (view?.sharedTransitionTag !== context.tag) {
            previous = undefined;
            continue;
        }
        const point = view.getLocationInWindow();
        const size = view?.getActualSize();
        if (!point || !size || size.width <= 0 || size.height <= 0) {
            previous = undefined;
            continue;
        }
        const box = [point.x, point.y, size.width, size.height];
        // Estimated row heights can adjust contentOffset after the first realization.
        // Require the same live cell/rectangle across layout passes before handing it off.
        if (previous?.view === view &&
            box.every((v, i) => Number.isFinite(v) && Math.abs(v - previous.box[i]) < 0.5))
            return view;
        previous = { view, box };
    }
}
/** Keep reader auto-focus from scrolling a recycled destination during its flight. */
export function suppressReturnAccessibility(page) {
    const native = page.nativeViewProtected;
    if (!native)
        return () => { };
    try {
        if (isIOS && UIAccessibilityIsVoiceOverRunning()) {
            const previous = native.accessibilityElementsHidden;
            native.accessibilityElementsHidden = true;
            return () => {
                if (native.accessibilityElementsHidden === true)
                    native.accessibilityElementsHidden = previous;
            };
        }
        if (!isIOS) {
            const manager = Application.android.context?.getSystemService(android.content.Context.ACCESSIBILITY_SERVICE);
            if (manager?.isTouchExplorationEnabled()) {
                const previous = native.getImportantForAccessibility(), hidden = android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS;
                native.setImportantForAccessibility(hidden);
                return () => {
                    if (native.getImportantForAccessibility() === hidden)
                        native.setImportantForAccessibility(previous);
                };
            }
        }
    }
    catch {
        /* An unavailable reader API cannot prevent navigation. */
    }
    return () => { };
}
export function focusReturnTarget(page, view) {
    if (!view || !view.isLoaded || view.page !== page)
        return;
    const native = view.nativeViewProtected, tag = view.sharedTransitionTag;
    // Visibility and the accessibility subtree were just restored. Let that
    // native turn finish; never focus an unloaded/recycled view or a later route.
    const focus = () => {
        if (!view.isLoaded ||
            view.page !== page ||
            page.frame?.currentPage !== page ||
            view.nativeViewProtected !== native ||
            view.sharedTransitionTag !== tag)
            return;
        try {
            if (isIOS) {
                if (UIAccessibilityIsVoiceOverRunning())
                    UIAccessibilityPostNotification(UIAccessibilityLayoutChangedNotification, native);
            }
            else {
                const manager = Application.android.context?.getSystemService(android.content.Context.ACCESSIBILITY_SERVICE);
                if (manager?.isTouchExplorationEnabled())
                    native?.performAccessibilityAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null);
            }
        }
        catch {
            /* Focus cannot change the navigation outcome. */
        }
    };
    try {
        if (isIOS)
            NSOperationQueue.mainQueue.addOperationWithBlock(focus);
        else
            native?.post(new java.lang.Runnable({ run: focus }));
    }
    catch {
        /* Focus cannot change the navigation outcome. */
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=return-target.js.map