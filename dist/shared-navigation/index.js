import { ReturnScope } from './return-signal.js';
import { Application, Image, } from '@nativescript/core';
import { assertBudget, assertNavigate, assertTag, assertVelocity, find, radius, supportedImage, } from './targets.js';
import { reducedMotion, onReducedMotion } from '../config.js';
import { getDriver } from '../driver/index.js';
import { capture, captureNavigationImage } from '../shared-layout/native.js';
import { resolveReturnTarget, validateReturnTarget, focusReturnTarget, suppressReturnAccessibility, } from './return-target.js';
export { resolveListTarget } from './return-target.js';
import { timing, tracks } from '../shared-layout/timing.js';
import { navigationScopes as scopes } from './scope.js';
export { sharedNavigationEntry } from './entry.js';
const routeOptions = Object.freeze({ animated: false });
/** Programmatic, same-Frame navigation. Core owns routes; Jolt owns a bounded native overlay. */
export function sharedNavigation(frame, options = {}) {
    if (scopes.has(frame))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'This Frame already has a shared navigation owner.' : joltErrorCode("JLY6D3T"));
    const defaultTiming = timing(options.transition);
    const navigationTimeout = options.navigationTimeout ?? 3000;
    const layoutTimeout = options.layoutTimeout ?? 500;
    const budget = options.maxSnapshotPixels ?? 8_000_000;
    for (const [key, value] of Object.entries({ navigationTimeout, layoutTimeout }))
        if (!Number.isFinite(value) || value <= 0 || value > 10_000)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `${key} must be positive and at most 10000 ms.` : joltErrorCode("J0PPS7Y"));
    assertBudget(budget);
    let state = 'idle';
    let cancel;
    const suspend = () => cancel?.('suspended');
    const unload = () => control.dispose();
    const releaseMotion = onReducedMotion((value) => {
        if (value)
            cancel?.('reduced-motion');
    });
    const control = {
        get state() {
            return state;
        },
        navigate(request) {
            assertTag(request.tag);
            assertNavigate(request.navigate);
            validateReturnTarget(request.returnTarget);
            assertVelocity(request.velocity);
            for (const key of ['holdSource', 'allowClippedSource'])
                if (request[key] !== undefined && typeof request[key] !== 'boolean')
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? `${key} must be boolean.` : joltErrorCode("JN51BF3"));
            if (request.onCaptured !== undefined && typeof request.onCaptured !== 'function')
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'onCaptured must be a function.' : joltErrorCode("JO23Z1H"));
            const requestedBudget = request.maxSnapshotPixels ?? budget;
            assertBudget(requestedBudget);
            const flightBudget = Math.min(budget, requestedBudget);
            const transition = timing(request.transition ?? defaultTiming);
            if (state !== 'idle')
                return {
                    finished: Promise.resolve({
                        status: 'unavailable',
                        reason: state === 'disposed' ? 'disposed' : 'busy',
                        navigated: false,
                    }),
                    cancel() { },
                };
            state = 'preparing';
            let settle;
            const finished = new Promise((resolve) => {
                settle = resolve;
            });
            const targetScope = new ReturnScope();
            let resolvedTarget;
            let fallbackRunning = false;
            let ended = false, navigated = false, navigationStarted = false;
            let detachIdentity;
            let restoreAccessibility;
            let flight, detach;
            let timer;
            let destination;
            let unavailable;
            let stagedTarget;
            let detachStaging;
            const disarmStaging = (release) => {
                const stop = detachStaging;
                detachStaging = stagedTarget = undefined;
                stop?.();
                if (release)
                    flight?.releaseTargets?.();
            };
            const sourcePage = frame.currentPage;
            const finish = (status, reason, error) => {
                if (ended)
                    return;
                if (!fallbackRunning &&
                    flight?.fade &&
                    navigated &&
                    status === 'unavailable' &&
                    request.returnTarget &&
                    !targetScope.signal.aborted &&
                    !reducedMotion()) {
                    fallbackRunning = true;
                    targetScope.abort();
                    disarmStaging(true);
                    detach?.();
                    detach = undefined;
                    if (timer !== undefined)
                        clearTimeout(timer);
                    timer = setTimeout(() => finish(status, reason, error), 500);
                    flight.fade(180, () => finish(status, reason, error));
                    return;
                }
                ended = true;
                targetScope.abort();
                if (timer !== undefined)
                    clearTimeout(timer);
                disarmStaging();
                detach?.();
                detachIdentity?.();
                frame.off('navigatingTo', navigating);
                frame.off('navigatedTo', arrived);
                destination?.off('unloaded', targetUnloaded);
                flight?.dispose();
                flight = undefined;
                restoreAccessibility?.();
                restoreAccessibility = undefined;
                cancel = undefined;
                if (state !== 'disposed')
                    state = 'idle';
                if (navigated && destination && request.returnTarget) {
                    let target = resolvedTarget;
                    if (!target)
                        try {
                            target = request.returnTarget.fallbackFocus?.(destination);
                        }
                        catch { }
                    focusReturnTarget(destination, target);
                }
                const result = { status, navigated };
                if (reason)
                    result.reason = reason;
                if (error !== undefined)
                    result.error = error;
                settle(result);
            };
            const bound = (milliseconds, status, reason) => {
                if (timer !== undefined)
                    clearTimeout(timer);
                timer = setTimeout(() => finish(status, reason), milliseconds);
            };
            const targetUnloaded = () => finish('cancelled', 'target-unloaded');
            const fail = (reason) => finish('unavailable', reason);
            const guard = (fn) => {
                try {
                    fn();
                }
                catch (error) {
                    finish('failed', 'preparation-failed', error);
                }
            };
            const navigating = (event) => {
                if (navigationStarted)
                    finish('cancelled', 'navigation-interrupted');
                navigationStarted = true;
                const page = event.entry?.resolvedPage;
                const driver = getDriver();
                if (ended ||
                    !flight?.hideTarget ||
                    !driver.afterLayout ||
                    !page ||
                    page === sourcePage)
                    return;
                let detachLayout;
                const arm = () => {
                    page.off('loaded', arm);
                    guard(() => {
                        detachLayout = driver.afterLayout(page, stage);
                    });
                };
                const stage = () => {
                    detachLayout = undefined;
                    if (!detachStaging)
                        return;
                    guard(() => {
                        const targets = find(page, request.tag, true);
                        const target = targets.length === 1 ? targets[0] : undefined;
                        if (stagedTarget && stagedTarget !== target)
                            flight?.releaseTargets?.();
                        if ((stagedTarget = target))
                            flight?.hideTarget?.(target);
                        arm();
                    });
                };
                detachStaging = () => {
                    detachLayout?.();
                    page.off('loaded', arm);
                    page.off('unloaded', targetUnloaded);
                };
                page.on('unloaded', targetUnloaded);
                if (page.isLoaded)
                    arm();
                else
                    page.on('loaded', arm);
            };
            const sources = find(sourcePage, request.tag, true);
            const source = sources[0];
            const image = source instanceof Image;
            const imageSrc = image ? source.src : undefined;
            const imageSource = image ? source.imageSource : undefined;
            const arrived = () => {
                if (ended)
                    return;
                destination = frame.currentPage;
                navigated = !!destination && destination !== sourcePage;
                if (!navigated) {
                    finish('unavailable', 'route-unchanged');
                    return;
                }
                if (unavailable && !request.returnTarget) {
                    finish('unavailable', unavailable);
                    return;
                }
                if (!destination || (!flight && !request.returnTarget)) {
                    finish('unavailable', 'missing-target');
                    return;
                }
                if (request.returnTarget)
                    restoreAccessibility = suppressReturnAccessibility(destination);
                destination.on('unloaded', targetUnloaded);
                bound(request.returnTarget
                    ? (request.returnTarget.timeout ?? 1500) + 100
                    : layoutTimeout, 'unavailable', 'layout-timeout');
                // Vue can mount the returning page's contents in its navigatedTo hook.
                void Promise.resolve().then(async () => {
                    if (ended || !destination)
                        return;
                    if (request.returnTarget) {
                        const result = await resolveReturnTarget(request.returnTarget, request.tag, destination, targetScope.signal);
                        if (ended || targetScope.signal.aborted)
                            return;
                        resolvedTarget = result.view;
                        if (result.reason)
                            return fail(result.reason);
                        if (unavailable || !flight)
                            return fail(unavailable ?? 'unsupported-source');
                    }
                    guard(() => {
                        const driver = getDriver();
                        if (!driver.afterLayout)
                            return fail('unsupported-layout');
                        detach = driver.afterLayout(destination, () => {
                            if (ended || !flight)
                                return;
                            guard(() => {
                                const targets = find(destination, request.tag, true);
                                if (targets.length !== 1)
                                    return fail(targets.length ? 'duplicate-target' : 'missing-target');
                                const target = targets[0];
                                if (request.returnTarget && target !== resolvedTarget)
                                    return fail('stale-target');
                                if (image &&
                                    (!supportedImage(target) ||
                                        (imageSrc !== target.src && imageSource !== target.imageSource)))
                                    return fail('unsupported-image');
                                if (!image && target instanceof Image)
                                    return fail('content-mismatch');
                                const identityChanged = () => finish('cancelled', 'target-identity-changed');
                                const identityEvents = [
                                    'bindingContextChange',
                                    'sharedTransitionTagChange',
                                    'imageSourceChange',
                                    'unloaded',
                                ];
                                for (const event of identityEvents)
                                    target.on(event, identityChanged);
                                detachIdentity = () => {
                                    for (const event of identityEvents)
                                        target.off(event, identityChanged);
                                };
                                // A recycled row must be visible again before the final target takes ownership.
                                disarmStaging(stagedTarget && stagedTarget !== target);
                                const geometry = flight.prepare(target, image, radius(target), flightBudget);
                                if (!geometry)
                                    return fail('unsupported-target');
                                const json = tracks(flight, JSON.parse(geometry), transition, request.velocity);
                                const duration = Math.max(...JSON.parse(json).tracks.map((track) => track.times.at(-1)));
                                state = 'running';
                                bound(duration + 500, 'cancelled', 'playback-timeout');
                                flight.play(json, (completed) => finish(completed ? 'completed' : 'cancelled', completed ? undefined : 'geometry-changed'));
                            });
                        });
                        destination.requestLayout();
                    });
                });
            };
            cancel = (reason) => finish('cancelled', reason);
            const handle = { finished, cancel: () => finish('cancelled', 'cancelled') };
            try {
                if (reducedMotion())
                    unavailable = 'reduced-motion';
                else if (!frame.isLoaded || !sourcePage?.isLoaded)
                    unavailable = 'unloaded';
                else if (sources.length !== 1)
                    unavailable = sources.length ? 'duplicate-source' : 'missing-source';
                else if (image && !supportedImage(source))
                    unavailable = 'unsupported-image';
                else {
                    try {
                        const r = radius(source);
                        flight = image
                            ? captureNavigationImage(source, r, flightBudget, request.allowClippedSource)
                            : capture(source, false, r, flightBudget);
                        if (!flight)
                            unavailable = 'unsupported-source';
                        else if (request.holdSource &&
                            !flight.holdPage?.(sourcePage, flightBudget)) {
                            flight.dispose();
                            flight = undefined;
                            unavailable = 'unsupported-source-page';
                        }
                    }
                    catch {
                        unavailable = 'native-unavailable';
                    }
                }
                if (flight)
                    request.onCaptured?.();
                frame.on('navigatingTo', navigating);
                frame.on('navigatedTo', arrived);
                bound(navigationTimeout, 'unavailable', 'navigation-timeout');
                const result = request.navigate(routeOptions);
                if (result && typeof result.then === 'function') {
                    void Promise.resolve(result).then(() => {
                        if (!ended && !navigated && frame.currentPage === sourcePage)
                            fail('route-unchanged');
                    }, (error) => finish('failed', 'navigation-failed', error));
                }
            }
            catch (error) {
                finish('failed', 'navigation-failed', error);
            }
            return handle;
        },
        dispose() {
            if (state === 'disposed')
                return;
            state = 'disposed';
            cancel?.('disposed');
            releaseMotion();
            frame.off('unloaded', unload);
            Application.off(Application.suspendEvent, suspend);
            scopes.delete(frame);
        },
    };
    scopes.set(frame, control);
    frame.on('unloaded', unload);
    Application.on(Application.suspendEvent, suspend);
    return control;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map