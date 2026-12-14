import { isIOS, ScrollView } from '@nativescript/core';
import { layout } from '@nativescript/core/utils/layout-helper';
import { GestureSurface } from '../gestures/index.js';
import { liveSpringDriver, nativeLiveNode, } from '../live-spring-driver.js';
import { retainScrollDelegate } from '../driver/ios-scroll-delegate.js';
import { nativeTracePosition } from './native.js';
import { handoffIds, handoffInput, handoffMotions, } from './scroll-handoff.js';
import { nativeProbe } from '../native-probe.js';
/** Isolated native contact replay. Uses the production gesture session's consumption code.
 * It holds the sheet at release; free spring settling and OS recognition are separate tests.
 */
export function nativeScrollHandoffTraceGraph(motions, surface, scroll, ids = handoffIds) {
    const config = handoffMotions(motions, ids);
    let parent = scroll.parent;
    while (parent && parent !== surface)
        parent = parent.parent;
    if (!(surface instanceof GestureSurface) ||
        !(scroll instanceof ScrollView) ||
        scroll.orientation !== 'vertical' ||
        parent !== surface ||
        !surface.isLoaded ||
        !scroll.isLoaded)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Handoff replay requires a loaded GestureSurface and descendant vertical ScrollView.' : joltErrorCode("J90I5UI"));
    if (isIOS
        ? typeof JoltGestureSession === 'undefined' ||
            !JoltGestureSession.supportsScrollReplay?.()
        : typeof org === 'undefined' ||
            !nativeProbe(() => org.rafaelaugusto.jolt.GestureSession.supportsScrollReplay()))
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Rebuild the native app to use scroll handoff replay.' : joltErrorCode("JDMCV8V"));
    if (Math.abs(scroll.scrollableHeight - config.scroll.max) > 1)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'The loaded scroll range differs from the recorded geometry.' : joltErrorCode("JYYCSI9"));
    if (isIOS
        ? JoltGestureSession.hasSession(surface.nativeViewProtected)
        : surface.nativeViewProtected.hasSession())
        throw new Error(process.env.NODE_ENV !== 'production' ? 'Replay requires an unowned gesture surface.' : joltErrorCode("JTIFCHD"));
    const count = () => isIOS ? JoltLiveSpring.nodeCount() : org.rafaelaugusto.jolt.LiveSpring.nodeCount();
    const baseline = count(), nodes = [];
    const surfaceInput = surface.isUserInteractionEnabled, scrollInput = scroll.isUserInteractionEnabled;
    let claimedInput = false;
    let binding, releaseDelegate = () => { }, disposed = false, ownsVelocity = false;
    let session;
    const dispose = () => {
        if (disposed)
            return;
        disposed = true;
        try {
            session?.dispose();
        }
        finally {
            releaseDelegate();
            binding?.cancel();
            nodes.forEach((node) => node.dispose());
            if (claimedInput) {
                surface.isUserInteractionEnabled = surfaceInput;
                scroll.isUserInteractionEnabled = scrollInput;
            }
        }
    };
    try {
        const physics = {
            stiffness: config.sheet.stiffness,
            damping: config.sheet.damping,
            mass: config.sheet.mass,
            restDelta: 0.001,
            restSpeed: 0.01,
        };
        for (const initial of [0, config.sheet.initial, 1, 0])
            nodes.push(liveSpringDriver().create(initial, physics, false));
        const options = JSON.stringify({
            replay: true,
            axis: 2,
            threshold: 8,
            failOffset: 12,
            minX: 0,
            maxX: 0,
            minY: config.sheet.min,
            maxY: config.sheet.max,
            minScale: 1,
            maxScale: 1,
            pinch: false,
            rotate: false,
            tap: false,
            doubleTap: false,
        });
        if (isIOS) {
            const n = nodes.map(nativeLiveNode);
            const native = JoltGestureSession.attachScrollXYScaleRotationOptionsOnState(surface.nativeViewProtected, scroll.nativeViewProtected, n[0], n[1], n[2], n[3], options, () => { });
            session = {
                input: (phase, delta, velocity) => native.replayScrollDeltaVelocity(phase, delta, velocity),
                offset: (value) => native.replayScrollOffset(value),
                dispose: () => native.dispose(),
            };
            releaseDelegate = retainScrollDelegate(scroll, () => native.refreshScrollDelegate());
        }
        else {
            const n = nodes.map(nativeLiveNode);
            const native = new org.rafaelaugusto.jolt.GestureSession(surface.nativeViewProtected, scroll.nativeViewProtected, n[0], n[1], n[2], n[3], options, new org.rafaelaugusto.jolt.GestureSession.Listener({ onState() { } }));
            session = {
                input: (phase, delta, velocity) => native.replayScroll(phase, delta, velocity),
                offset: (value) => native.replayScrollOffset(value),
                dispose: () => native.dispose(),
            };
        }
        // Claim input and bind only after native ownership validation succeeds.
        claimedInput = true;
        surface.isUserInteractionEnabled = false;
        scroll.isUserInteractionEnabled = false;
        binding = nodes[1].bind(surface, 'y', []);
        session.offset(config.scroll.initial);
    }
    catch (error) {
        dispose();
        throw error;
    }
    const input = handoffInput((phase, delta, velocity) => {
        const before = nodes[1].position();
        session.input(phase, delta, velocity);
        ownsVelocity = phase === 2 && nodes[1].position() !== before;
    });
    return {
        input(event) {
            if (disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Handoff graph is disposed.' : joltErrorCode("J7BNZFO"));
            if (event.type === 'gesture' && event.id === ids.sheet)
                input.gesture(event);
            else if (event.type === 'scroll' && event.id === ids.scroll) {
                if (event.offset < 0 || event.offset > config.scroll.max)
                    throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Scroll offset is outside the recorded bounds.' : joltErrorCode("JOT4EKA"));
                session.offset(event.offset);
            }
            else if (event.type === 'lifecycle')
                input.lifecycle(event.state);
            else
                throw new Error(process.env.NODE_ENV !== 'production' ? `Handoff has no adapter for ${event.type}.` : joltErrorCode("JYPJ1SG"));
        },
        read(id) {
            if (id !== ids.sheet && id !== ids.scroll)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Unknown handoff view ID.' : joltErrorCode("J6CFKP5"));
            const offset = isIOS
                ? scroll.nativeViewProtected.contentOffset.y +
                    scroll.nativeViewProtected.adjustedContentInset.top
                : layout.toDeviceIndependentPixels(scroll.nativeViewProtected.getScrollY());
            return {
                position: id === ids.sheet ? nativeTracePosition(surface, 'y') : offset,
                velocity: id === ids.sheet && ownsVelocity ? nodes[1].velocity() : 0,
                settled: !input.contact && !nodes[1].moving(),
            };
        },
        dispose,
        resources: () => (disposed ? Math.max(0, count() - baseline) : nodes.length + 2),
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=scroll-handoff-native.js.map