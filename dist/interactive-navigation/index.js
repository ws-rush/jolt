import { ReturnScope } from '../shared-navigation/return-signal.js';
export { interactiveModal } from './modal.js';
import { Application, Image, isIOS, SharedTransition, Transition, Trace, } from '@nativescript/core';
import { resolveReturnTarget, validateReturnTarget, focusReturnTarget, } from '../shared-navigation/return-target.js';
import { find, radius, supportedImage } from '../shared-navigation/targets.js';
import { onReducedMotion, reducedMotion, timeScale } from '../config.js';
import { springPhysics } from '../spring.js';
import { springs } from '../transition.js';
class PageMotion extends Transition {
    hooks;
    constructor(hooks) {
        super();
        this.hooks = hooks;
    }
    setupInteractiveGesture(callback) {
        this.hooks.setup(callback);
    }
    iosNavigatedController(nav, operation, from, to) {
        return this.hooks.navigated(this, nav, operation, from, to);
    }
    iosInteractionDismiss() {
        return this.hooks.interaction();
    }
}
/** Interactive iOS page navigation using Core's existing UINavigationController delegate. */
export function interactiveNavigation(frame, options = {}) {
    if (options.shared &&
        (typeof options.shared.tag !== 'string' || !options.shared.tag.trim()))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A nonempty sharedTransitionTag is required.' : joltErrorCode("JXTOUVB"));
    validateReturnTarget(options.shared?.returnTarget);
    const budget = options.shared?.maxSnapshotPixels ?? 8_000_000;
    if (!Number.isSafeInteger(budget) || budget <= 0 || budget > 32_000_000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'maxSnapshotPixels must be a positive integer at most 32000000.' : joltErrorCode("J9PA1TB"));
    const input = typeof options.spring === 'string' ? springs[options.spring] : options.spring;
    if (options.spring !== undefined && !input)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown navigation spring.' : joltErrorCode("J9EI7B4"));
    for (const [key, value] of Object.entries(input ?? {})) {
        if (!['type', 'duration', 'bounce', 'stiffness', 'damping', 'mass'].includes(key))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unsupported navigation spring option: ${key}.` : joltErrorCode("J4WR3T2"));
        if (key === 'type' && value !== 'spring')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Interactive navigation requires a spring.' : joltErrorCode("J352O7R"));
        if (key !== 'type' && (typeof value !== 'number' || !Number.isFinite(value)))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `${key} must be finite.` : joltErrorCode("JVGNT38"));
        if (['duration', 'stiffness', 'mass'].includes(key) && value <= 0)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? `${key} must be positive.` : joltErrorCode("JF4GAJC"));
        if (key === 'damping' && value < 0)
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'damping must be nonnegative.' : joltErrorCode("J3NSY0F"));
    }
    const physics = springPhysics(input ?? springs.smooth);
    if (Object.values(physics).some((value) => !Number.isFinite(value)))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Navigation spring physics must be finite.' : joltErrorCode("J950TUK"));
    const supported = isIOS && typeof JoltInteractiveNavigation !== 'undefined';
    let state = 'ready';
    let native, page;
    let candidate;
    let start;
    let transitioning = false;
    let fromPage, toPage;
    let shared;
    let targetScope;
    let detachTarget;
    let resolvedReturn;
    let returning = false;
    let suspended = false;
    let resumeTimer;
    const originalPage = frame.currentPage;
    function prepareShared() {
        if (!native || !options.shared)
            return;
        if (returning && options.shared.returnTarget && toPage) {
            targetScope?.abort();
            detachTarget?.();
            detachTarget = undefined;
            const scope = (targetScope = new ReturnScope());
            resolvedReturn = undefined;
            const targetPage = toPage, owner = native, sharedOptions = options.shared;
            void resolveReturnTarget(sharedOptions.returnTarget, sharedOptions.tag, targetPage, scope.signal).then((result) => {
                if (scope.signal.aborted || state === 'disposed' || native !== owner)
                    return;
                if (result.view) {
                    resolvedReturn = result.view;
                    installShared();
                    const target = result.view;
                    const invalidated = () => {
                        shared = { status: 'unavailable', reason: 'target-invalidated' };
                        owner.cancel();
                    };
                    const events = [
                        'bindingContextChange',
                        'sharedTransitionTagChange',
                        'imageSourceChange',
                        'unloaded',
                    ];
                    for (const event of events)
                        target.on(event, invalidated);
                    detachTarget = () => {
                        for (const event of events)
                            target.off(event, invalidated);
                    };
                }
                else
                    shared = { status: 'unavailable', reason: result.reason };
                owner.completeSharedPreparation();
            });
            return;
        }
        installShared();
    }
    function installShared() {
        if (!native || !options.shared)
            return;
        const unavailable = (reason) => {
            shared = { status: 'unavailable', reason };
        };
        if (reducedMotion())
            return unavailable('reduced-motion');
        const sources = find(fromPage, options.shared.tag, true), targets = find(toPage, options.shared.tag, true);
        if (sources.length !== 1)
            return unavailable(sources.length ? 'duplicate-source' : 'missing-source');
        if (targets.length !== 1)
            return unavailable(targets.length ? 'duplicate-target' : 'missing-target');
        const source = sources[0], target = targets[0], image = source instanceof Image;
        if (image &&
            (!supportedImage(source) ||
                !supportedImage(target) ||
                (source.src !== target.src && source.imageSource !== target.imageSource)))
            return unavailable('unsupported-image');
        if (!image && target instanceof Image)
            return unavailable('content-mismatch');
        try {
            shared = native.prepareSharedFromToImageFromRadiusToRadiusMaxPixels(source.nativeViewProtected, target.nativeViewProtected, image, radius(source), radius(target), budget)
                ? { status: 'ready' }
                : { status: 'unavailable', reason: 'unsupported-geometry' };
        }
        catch {
            unavailable('native-unavailable');
        }
    }
    let transition;
    let releaseMotion;
    const emit = (next, outcome, release) => {
        if (state === 'disposed')
            return;
        state = next;
        try {
            options.onState?.({
                state,
                ...(shared ? { shared } : {}),
                ...(outcome ? { outcome } : {}),
                ...(release ? { release } : {}),
            });
        }
        catch (error) {
            Trace.write(`Interactive navigation observer failed: ${String(error)}`, 'Jolt', Trace.messageType.error);
        }
    };
    const cancel = () => {
        targetScope?.abort();
        native?.cancel();
    };
    const suspend = () => {
        suspended = true;
        if (resumeTimer !== undefined)
            clearTimeout(resumeTimer);
        resumeTimer = undefined;
        cancel();
    };
    const unload = () => {
        // Core unloads the root view in the background, without removing its routes.
        if (suspended)
            cancel();
        else
            control.dispose();
    };
    const shown = () => native?.sync();
    const swipeChanged = () => {
        void Promise.resolve().then(shown);
    };
    const arrived = () => {
        if (transitioning)
            return;
        // clearHistory/replace/programmatic pop also release the entry's recognizer.
        if (page &&
            frame.currentPage !== page &&
            !frame.backStack.some((entry) => entry.resolvedPage === page))
            void Promise.resolve().then(() => control.dispose());
        else
            shown();
    };
    const resume = () => {
        suspended = false;
        // Core raises resume before reloading the root. A macrotask lets that load
        // finish, including when native callbacks drain JS microtasks in between.
        if (resumeTimer !== undefined)
            clearTimeout(resumeTimer);
        resumeTimer = setTimeout(() => {
            resumeTimer = undefined;
            if (frame.isLoaded)
                arrived();
            else
                control.dispose();
        }, 0);
    };
    const entering = (args) => {
        const event = args;
        if (!page && !event.isBack)
            candidate = event.entry?.resolvedPage;
    };
    const hooks = {
        setup(callback) {
            start = callback;
        },
        navigated(current, nav, operation, from, to) {
            if (state === 'disposed' || nav !== frame.ios.controller)
                return undefined;
            if (operation === 1) {
                // An entry owns one transition. Reusing its instance never steals another page.
                if (page || candidate?.ios !== to)
                    return undefined;
                page = candidate;
                page.on('enableSwipeBackNavigationChange', swipeChanged);
            }
            if (!page)
                return undefined;
            const pages = [
                originalPage,
                page,
                ...frame.backStack.map((entry) => entry.resolvedPage),
            ];
            fromPage = pages.find((candidate) => candidate?.ios === from);
            toPage = pages.find((candidate) => candidate?.ios === to);
            shared = undefined;
            returning = operation !== 1;
            transitioning = true;
            if (!native) {
                native = JoltInteractiveNavigation.attachStiffnessDampingMassShouldBeginOnEvent(nav, physics.stiffness, physics.damping, physics.mass, () => {
                    try {
                        return (state === 'idle' &&
                            !suspended &&
                            frame.isLoaded &&
                            !!start &&
                            !reducedMotion() &&
                            !!page &&
                            frame.currentPage === page &&
                            page.enableSwipeBackNavigation &&
                            frame.canGoBack() &&
                            (options.canBegin?.() ?? true) === true);
                    }
                    catch {
                        return false;
                    }
                }, (event) => {
                    if (state === 'disposed')
                        return;
                    if (event === 8) {
                        prepareShared();
                        return;
                    }
                    if (event === 2) {
                        transitioning = true;
                        frame.transitionId = current.id;
                        SharedTransition.updateState(current.id, {
                            interactiveBegan: true,
                            interactiveCancelled: false,
                        });
                        emit('dragging');
                        start?.();
                    }
                    else if (event === 3 || event === 4) {
                        emit(event === 3 ? 'finishing' : 'cancelling', undefined, native && { progress: native.progress, velocity: native.velocity });
                    }
                    else if (event === 0)
                        emit('animating');
                    else {
                        targetScope?.abort();
                        targetScope = undefined;
                        detachTarget?.();
                        detachTarget = undefined;
                        if (returning && event !== 6 && toPage && options.shared?.returnTarget) {
                            let focus = resolvedReturn;
                            if (!focus)
                                try {
                                    focus = options.shared.returnTarget.fallbackFocus?.(toPage);
                                }
                                catch { }
                            focusReturnTarget(toPage, focus);
                        }
                        transitioning = false;
                        SharedTransition.updateState(current.id, {
                            interactiveBegan: false,
                            interactiveCancelled: event === 6,
                        });
                        emit('idle', event === 5 ? 'completed' : event === 6 ? 'cancelled' : undefined);
                        arrived();
                    }
                });
            }
            if (options.shared)
                native.sharedEnabled = true;
            native.sharedDeferred = !!(returning && options.shared?.returnTarget);
            native.prepareOperationPresentedReducedTimeScale(operation, page.ios, reducedMotion(), timeScale());
            return native;
        },
        interaction() {
            return native?.interactive ? native : undefined;
        },
    };
    const control = {
        supported,
        get transition() {
            return transition;
        },
        get state() {
            return state;
        },
        cancel,
        dispose() {
            if (state === 'disposed')
                return;
            targetScope?.abort();
            targetScope = undefined;
            detachTarget?.();
            detachTarget = undefined;
            // Complete UIKit's context before releasing Core's interactive state.
            native?.disposeRestoringSwipe(!!page?.enableSwipeBackNavigation && frame.canGoBack());
            native = undefined;
            emit('disposed');
            releaseMotion?.();
            if (resumeTimer !== undefined)
                clearTimeout(resumeTimer);
            resumeTimer = undefined;
            frame.off('unloaded', unload);
            frame.off('navigatingTo', entering);
            frame.off('navigatedTo', arrived);
            frame.off('viewControllerShown', shown);
            Application.off(Application.suspendEvent, suspend);
            Application.off(Application.resumeEvent, resume);
            if (transition?.instance)
                SharedTransition.finishState(transition.instance.id);
            page?.off('enableSwipeBackNavigationChange', swipeChanged);
            start = undefined;
            page = undefined;
            candidate = undefined;
            fromPage = undefined;
            toPage = undefined;
        },
    };
    if (supported) {
        if (!frame.isLoaded || !frame.ios?.controller)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Create interactiveNavigation after the Frame is loaded.' : joltErrorCode("J1ZYG98"));
        transition = SharedTransition.custom(new PageMotion(hooks), {
            interactive: { dismiss: {} },
        });
        frame.on('navigatingTo', entering);
        frame.on('navigatedTo', arrived);
        frame.on('viewControllerShown', shown);
        frame.on('unloaded', unload);
        Application.on(Application.suspendEvent, suspend);
        Application.on(Application.resumeEvent, resume);
        releaseMotion = onReducedMotion((value) => {
            if (value)
                cancel();
        });
    }
    return control;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=index.js.map