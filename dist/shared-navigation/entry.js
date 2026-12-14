import { Application, Image, isIOS, isAndroid, Trace, } from '@nativescript/core';
import { onReducedMotion, reducedMotion } from '../config.js';
import { interactiveNavigation, } from '../interactive-navigation/index.js';
import { predictiveBack } from '../predictive-back/index.js';
import { nativeBackSessions } from '../predictive-back/presentation.js';
import { springs } from '../transition.js';
import { timing } from '../shared-layout/timing.js';
import { assertBudget, assertNavigate, assertTag, assertVelocity, find, radius, supportedImage, } from './targets.js';
import { validateReturnTarget } from './return-target.js';
import { navigationScopes } from './scope.js';
import { sharedNavigation, } from './index.js';
/** One stable image/card entry. Routes stay with Frame/router; native back owns shared presentation. */
export function sharedNavigationEntry(frame, options) {
    assertTag(options?.tag);
    validateReturnTarget(options.returnTarget);
    if (options.canBegin !== undefined && typeof options.canBegin !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'canBegin must be a function.' : joltErrorCode("J5RARUH"));
    if (typeof options.back !== 'function')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A back callback is required.' : joltErrorCode("J6MSJKN"));
    const input = typeof options.spring === 'string'
        ? Object.hasOwn(springs, options.spring)
            ? springs[options.spring]
            : undefined
        : options.spring;
    if (options.spring !== undefined && !input)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown shared navigation spring.' : joltErrorCode("JG8MD99"));
    if (input !== undefined && (typeof input !== 'object' || Array.isArray(input)))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'spring must be a named spring or a physics object.' : joltErrorCode("JGT05LR"));
    if (input && 'type' in input && input.type !== 'spring')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Interactive shared navigation requires a spring.' : joltErrorCode("JLNDYUS"));
    for (const key of Object.keys(input ?? {}))
        if (!['type', 'duration', 'bounce', 'stiffness', 'damping', 'mass'].includes(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported spring option: ${key}.` : joltErrorCode("J3V8V1O"));
    const transition = timing({ ...(input ?? springs.smooth), type: 'spring' });
    const budget = options.maxSnapshotPixels ?? 8_000_000, timeout = options.navigationTimeout ?? 5000;
    assertBudget(budget);
    if (!Number.isFinite(timeout) || timeout <= 0 || timeout > 10_000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'navigationTimeout must be positive and at most 10000 ms.' : joltErrorCode("J0ZHUOV"));
    if (!frame.isLoaded || !frame.currentPage)
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Create sharedNavigationEntry after the Frame is loaded.' : joltErrorCode("JYOMJPX"));
    const sourcePage = frame.currentPage;
    let originalSource, originalStamp;
    let page, state = 'ready';
    let shared;
    let ios, back;
    let scene;
    let flight;
    let forwardOwner, ownedForward = false;
    let opening = false, queuedBack = false, used = false, backInFlight = false;
    let handingOff = false;
    let cancelPendingBack;
    let timer, reload;
    let finishOpen;
    const emit = (next, extra = {}) => {
        if (state === 'disposed')
            return;
        state = next;
        try {
            options.onState?.({ state, ...(shared ? { shared } : {}), ...extra });
        }
        catch (error) {
            Trace.write(`Shared navigation observer failed: ${String(error)}`, 'Jolt', Trace.messageType.error);
        }
    };
    const unavailable = (reason) => {
        shared = { status: 'unavailable', reason };
    };
    const finishBack = (completed) => {
        backInFlight = false;
        if (timer !== undefined)
            clearTimeout(timer);
        timer = undefined;
        if (state === 'disposed')
            return;
        emit('idle', { outcome: completed ? 'completed' : 'cancelled' });
        if (completed)
            control.dispose();
    };
    function completeOpen(result) {
        if (!opening || state === 'disposed')
            return;
        opening = false;
        if (timer !== undefined)
            clearTimeout(timer);
        timer = undefined;
        if (ownedForward)
            forwardOwner?.dispose();
        forwardOwner = flight = undefined;
        const resolve = finishOpen;
        finishOpen = undefined;
        if (result.navigated) {
            page = frame.currentPage;
            page.on('loaded', scheduleBind);
            bindAndroid();
            emit('idle');
            resolve?.(result);
            if (queuedBack) {
                queuedBack = false;
                control.back();
            }
        }
        else {
            resolve?.(result);
            control.dispose();
        }
    }
    function scheduleBind() {
        if (reload !== undefined)
            clearTimeout(reload);
        reload = setTimeout(bindAndroid, 0);
    }
    function bindAndroid() {
        if (!isAndroid ||
            opening ||
            state === 'disposed' ||
            !page?.isLoaded ||
            frame.currentPage !== page ||
            (back?.supported && back.state !== 'disposed'))
            return;
        back?.dispose();
        const targets = find(page, options.tag), target = targets[0];
        const sources = find(sourcePage, options.tag), source = sources[0];
        if (targets.length !== 1)
            unavailable(targets.length ? 'duplicate-target' : 'missing-target');
        else if (sources.length !== 1)
            unavailable(sources.length ? 'duplicate-source' : 'missing-source');
        else if (source instanceof Image &&
            (!supportedImage(target) ||
                (source.src !== target.src && source.imageSource !== target.imageSource)))
            unavailable('unsupported-image');
        else if (source && source instanceof Image !== target instanceof Image)
            unavailable('content-mismatch');
        else if (scene && target) {
            scene.bind(target.nativeViewProtected, radius(target));
            shared = { status: 'ready' };
        }
        if (shared?.status === 'unavailable' && scene) {
            scene.dispose();
            scene = undefined;
        }
        back = predictiveBack(page, options.returnTarget ? { scale: [1, 0.96], y: [0, 24] } : { opacity: [1, 1] }, {
            spring: options.spring,
            commitTimeout: timeout,
            commit: async (opts) => {
                if (frame.currentPage !== page || backInFlight)
                    return false;
                if (options.canBegin && !options.canBegin())
                    return false;
                backInFlight = true;
                try {
                    return options.returnTarget
                        ? (await resolvedBack()).navigated
                        : await committedBack(opts);
                }
                finally {
                    backInFlight = false;
                }
            },
            onState(event) {
                if (state === 'disposed')
                    return;
                if (handingOff)
                    return;
                if (event.state === 'tracking' || event.state === 'finishing') {
                    if (scene) {
                        const current = find(sourcePage, options.tag);
                        if (current.length !== 1 ||
                            current[0] !== originalSource ||
                            sourceStamp(current[0], sourcePage) !== originalStamp) {
                            scene.dispose();
                            scene = undefined;
                            unavailable('source-invalidated');
                        }
                    }
                    if (reducedMotion())
                        unavailable('reduced-motion');
                    else if (scene)
                        if (scene.isAnimating())
                            shared = { status: 'ready' };
                        else
                            unavailable(scene.getFailureReason());
                }
                if (event.state === 'disposed') {
                    back = undefined;
                    return;
                }
                const extra = {};
                if (event.outcome)
                    extra.outcome = event.outcome;
                if (event.release)
                    extra.release = event.release;
                emit(event.state, extra);
                if (event.outcome === 'completed')
                    control.dispose();
            },
        });
        if (scene)
            nativeBackSessions.get(back)?.setSharedScene(scene);
        if (!back.supported)
            unavailable('unsupported-platform');
    }
    function committedBack(opts) {
        const departing = page;
        return new Promise((resolve, reject) => {
            let ended = false, accepted = false, navigated = false;
            const finish = (result, error) => {
                if (ended)
                    return;
                ended = true;
                clearTimeout(waitTimer);
                frame.off('navigatedTo', onNavigated);
                if (cancelPendingBack === abort)
                    cancelPendingBack = undefined;
                if (result === undefined)
                    reject(error);
                else
                    resolve(result);
            };
            const onNavigated = () => {
                if (frame.currentPage !== departing && ((navigated = true), accepted))
                    finish(true);
            };
            const abort = () => finish(false);
            const waitTimer = setTimeout(abort, timeout);
            cancelPendingBack = abort;
            // Core.goBack() queues native navigation. Its return value is not a drawn page.
            frame.on('navigatedTo', onNavigated);
            try {
                Promise.resolve(options.back(opts)).then((result) => {
                    if (result === false)
                        finish(false);
                    else if (((accepted = true), navigated))
                        finish(true);
                }, (error) => finish(undefined, error));
            }
            catch (error) {
                finish(undefined, error);
            }
        });
    }
    async function resolvedBack(handoff) {
        const existing = navigationScopes.get(frame);
        const owner = existing ??
            sharedNavigation(frame, {
                transition,
                navigationTimeout: timeout,
                maxSnapshotPixels: budget,
            });
        const owned = !existing;
        // Preserve a caller-owned Frame controller; only release the controller created here.
        try {
            const operation = owner.navigate({
                allowClippedSource: !!handoff,
                velocity: handoff?.velocity,
                tag: options.tag,
                returnTarget: options.returnTarget,
                holdSource: true,
                transition,
                navigate: (opts) => options.back(opts),
            });
            flight = operation;
            const result = await operation.finished;
            if (result.status === 'completed')
                shared = { status: 'ready' };
            else
                unavailable(result.reason ?? 'return-unavailable');
            return result;
        }
        finally {
            flight = undefined;
            if (owned)
                owner.dispose();
        }
    }
    function arrived() {
        if (opening && isIOS && ios && !ios.supported && frame.currentPage !== sourcePage) {
            completeOpen({
                status: 'unavailable',
                reason: 'unsupported-platform',
                navigated: true,
            });
            return;
        }
        if (opening || !page || backInFlight || state === 'disposed')
            return;
        if (frame.currentPage === page)
            scheduleBind();
        else if (!frame.backStack.some((entry) => entry.resolvedPage === page))
            void Promise.resolve().then(() => {
                if (state !== 'disposed' &&
                    !backInFlight &&
                    !opening &&
                    !['animating', 'finishing', 'dragging'].includes(ios?.state))
                    control.dispose();
            });
    }
    const suspend = () => control.dispose();
    const control = {
        get state() {
            return state;
        },
        open(navigate) {
            assertNavigate(navigate);
            if (used || state !== 'ready')
                return Promise.resolve({
                    status: 'unavailable',
                    reason: state === 'disposed' ? 'disposed' : 'busy',
                    navigated: false,
                });
            if (frame.currentPage !== sourcePage)
                return Promise.resolve({
                    status: 'unavailable',
                    reason: 'source-changed',
                    navigated: false,
                });
            const sources = find(sourcePage, options.tag, true);
            originalSource = sources.length === 1 ? sources[0] : undefined;
            originalStamp = originalSource ? sourceStamp(originalSource, sourcePage) : undefined;
            used = true;
            opening = true;
            const promise = new Promise((resolve) => {
                finishOpen = resolve;
            });
            emit('opening');
            if (control.state === 'disposed')
                return promise;
            timer = setTimeout(() => {
                completeOpen({
                    status: 'unavailable',
                    reason: 'navigation-timeout',
                    navigated: frame.currentPage !== sourcePage,
                });
                control.dispose();
            }, timeout);
            const failOpen = (error) => {
                completeOpen({
                    status: 'failed',
                    reason: 'navigation-failed',
                    navigated: frame.currentPage !== sourcePage,
                    error,
                });
                control.dispose();
            };
            try {
                if (isIOS) {
                    ios = interactiveNavigation(frame, {
                        spring: options.spring,
                        shared: {
                            tag: options.tag,
                            maxSnapshotPixels: budget,
                            returnTarget: options.returnTarget,
                        },
                        canBegin: () => !backInFlight && (options.canBegin?.() ?? true),
                        onState(event) {
                            if (state === 'disposed')
                                return;
                            if (handingOff)
                                return;
                            if (event.shared)
                                shared = event.shared;
                            if (event.state === 'idle') {
                                if (opening)
                                    completeOpen({
                                        status: shared?.status === 'ready' ? 'completed' : 'unavailable',
                                        navigated: frame.currentPage !== sourcePage,
                                        ...(shared?.reason ? { reason: shared.reason } : {}),
                                    });
                                else
                                    finishBack(frame.currentPage !== page);
                            }
                            else if (event.state === 'disposed') {
                                if (!opening && frame.currentPage !== page)
                                    control.dispose();
                            }
                            else
                                emit(event.state === 'animating'
                                    ? opening
                                        ? 'opening'
                                        : 'finishing'
                                    : event.state === 'dragging'
                                        ? 'tracking'
                                        : event.state, event.release ? { release: event.release } : {});
                        },
                    });
                    const result = navigate(ios.supported ? { transition: ios.transition } : { animated: false });
                    if (result && typeof result.then === 'function')
                        Promise.resolve(result).then(() => {
                            if (opening && (ios?.state === 'ready' || !ios?.supported))
                                completeOpen({
                                    status: 'unavailable',
                                    reason: frame.currentPage === sourcePage
                                        ? 'route-unchanged'
                                        : 'unsupported-platform',
                                    navigated: frame.currentPage !== sourcePage,
                                });
                        }, failOpen);
                }
                else {
                    const matches = find(sourcePage, options.tag, true), source = matches[0];
                    if (reducedMotion())
                        unavailable('reduced-motion');
                    else if (matches.length !== 1)
                        unavailable(matches.length ? 'duplicate-source' : 'missing-source');
                    else if (source instanceof Image && !supportedImage(source))
                        unavailable('unsupported-image');
                    else if (options.returnTarget)
                        unavailable('target-resolved-on-return');
                    else if (isAndroid &&
                        typeof org !== 'undefined' &&
                        !!org.rafaelaugusto?.jolt?.SharedNavigationScene &&
                        android.os.Build.VERSION.SDK_INT >= 34) {
                        try {
                            scene =
                                org.rafaelaugusto.jolt.SharedNavigationScene.capture(source.nativeViewProtected, sourcePage.nativeViewProtected, source instanceof Image, radius(source), budget) ?? undefined;
                        }
                        catch {
                            unavailable('unsupported-source');
                        }
                        if (!scene)
                            unavailable('unsupported-source');
                    }
                    else
                        unavailable('unsupported-platform');
                    forwardOwner = navigationScopes.get(frame);
                    ownedForward = !forwardOwner;
                    forwardOwner ??= sharedNavigation(frame, {
                        transition,
                        navigationTimeout: timeout,
                        maxSnapshotPixels: budget,
                        layoutTimeout: 1500,
                    });
                    flight = forwardOwner.navigate({
                        tag: options.tag,
                        navigate,
                        transition,
                        maxSnapshotPixels: Math.max(1, budget - (scene?.pixels() ?? 0)),
                    });
                    flight.finished.then((result) => completeOpen(result));
                }
            }
            catch (error) {
                failOpen(error);
            }
            return promise;
        },
        back() {
            if (state === 'disposed' || state === 'ready' || backInFlight)
                return;
            if (opening) {
                queuedBack = true;
                return;
            }
            if (state !== 'idle' && state !== 'cancelling')
                return;
            if (back && back.state !== 'disposed') {
                back.back();
                return;
            }
            backInFlight = true;
            emit('committing');
            if (control.state === 'disposed')
                return;
            timer = setTimeout(() => {
                unavailable('navigation-timeout');
                control.dispose();
            }, timeout);
            Promise.resolve()
                .then(() => state === 'disposed'
                ? false
                : options.returnTarget && !ios?.supported
                    ? resolvedBack().then((result) => result.navigated)
                    : options.back(isIOS && ios?.supported ? {} : { animated: false }))
                .then((result) => {
                // Core.goBack() returns void before UIKit finishes its transition.
                if (result !== false &&
                    isIOS &&
                    ios?.supported &&
                    ['animating', 'finishing', 'cancelling', 'dragging'].includes(ios.state))
                    return;
                finishBack(result !== false && frame.currentPage !== page);
            }, () => finishBack(false));
        },
        async returnToSource(handoff = {}) {
            assertVelocity(handoff.velocity);
            if (state !== 'idle' || backInFlight || opening || frame.currentPage !== page)
                return {
                    status: 'unavailable',
                    navigated: false,
                    reason: state === 'disposed' ? 'disposed' : 'busy',
                };
            backInFlight = true;
            handingOff = true;
            emit('committing');
            let result;
            try {
                result =
                    control.state === 'disposed'
                        ? { status: 'cancelled', navigated: false, reason: 'disposed' }
                        : await resolvedBack(handoff);
            }
            catch (error) {
                result = {
                    status: 'failed',
                    navigated: frame.currentPage !== page,
                    reason: 'navigation-failed',
                    error,
                };
            }
            finally {
                handingOff = false;
                backInFlight = false;
            }
            if (control.state !== 'disposed') {
                emit('idle', { outcome: result.navigated ? 'completed' : 'cancelled' });
                if (result.navigated)
                    control.dispose();
                else
                    scheduleBind();
            }
            return result;
        },
        cancel() {
            queuedBack = false;
            flight?.cancel();
            if (opening)
                control.dispose();
            else {
                ios?.cancel();
                back?.cancel();
            }
        },
        dispose() {
            if (state === 'disposed')
                return;
            emit('disposed');
            cancelPendingBack?.();
            queuedBack = false;
            if (timer !== undefined)
                clearTimeout(timer);
            if (reload !== undefined)
                clearTimeout(reload);
            finishOpen?.({
                status: 'cancelled',
                reason: 'disposed',
                navigated: frame.currentPage !== sourcePage,
            });
            opening = false;
            flight?.cancel();
            if (ownedForward)
                forwardOwner?.dispose();
            back?.dispose();
            scene?.dispose();
            ios?.dispose();
            finishOpen = flight = forwardOwner = back = scene = ios = undefined;
            frame.off('navigatedTo', arrived);
            frame.off('unloaded', suspend);
            page?.off('loaded', scheduleBind);
            Application.off(Application.suspendEvent, suspend);
            offMotion();
        },
    };
    const offMotion = onReducedMotion((value) => {
        if (value)
            control.cancel();
    });
    frame.on('navigatedTo', arrived);
    frame.on('unloaded', suspend);
    Application.on(Application.suspendEvent, suspend);
    return control;
}
// Reject a changed static source before the first visual frame, including layout writes
// waiting for the covered page to be realized. Dynamic return targets resolve separately.
function sourceStamp(view, page) {
    const keys = 'width,height,minWidth,minHeight,marginTop,marginRight,marginBottom,marginLeft,paddingTop,paddingRight,paddingBottom,paddingLeft,horizontalAlignment,verticalAlignment,translateX,translateY,scaleX,scaleY,rotate,opacity,borderRadius,backgroundColor,color,fontSize,fontFamily,fontWeight'.split(',');
    const rows = [];
    const geometry = (v) => keys.map((key) => String(v[key] ?? ''));
    for (let p = view.parent; p; p = p.parent) {
        rows.push(geometry(p));
        if (p === page)
            break;
    }
    const visit = (v) => {
        rows.push([
            geometry(v),
            String(v.text ?? ''),
            v instanceof Image ? [String(v.src), v.stretch] : [],
        ]);
        v.eachChildView((child) => (visit(child), true));
    };
    visit(view);
    return JSON.stringify(rows);
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=entry.js.map