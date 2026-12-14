// The NativeScript bridge exposes AppKit classes after objc.import('AppKit').
const api = globalThis;
const rect = (box) => ({
    x: box.origin.x,
    y: box.origin.y,
    width: box.size.width,
    height: box.size.height,
});
/** Frame in the native superview's layout coordinates, before layer transforms. */
export const layoutFrame = (view) => rect(view.frame);
export function scrollSource(scrollView) {
    const clip = scrollView.contentView;
    const document = scrollView.documentView;
    if (!clip || !document)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected an NSScrollView with a document view.' : joltErrorCode("J43F3U6"));
    function normalized(box) {
        const frame = rect(box);
        if (!document.flipped)
            frame.y =
                document.bounds.origin.y + document.bounds.size.height - frame.y - frame.height;
        return frame;
    }
    return {
        viewport: () => normalized(clip.documentVisibleRect),
        frame(target) {
            const view = target;
            return normalized(document.convertRectFromView(view.frame, view.superview));
        },
        subscribe(listener) {
            clip.postsBoundsChangedNotifications = true;
            const center = api.NSNotificationCenter.defaultCenter;
            const token = center.addObserverForNameObjectQueueUsingBlock('NSViewBoundsDidChangeNotification', clip, null, listener);
            return () => center.removeObserver(token);
        },
    };
}
// A view can leave a still-visible window without an occlusion notification.
let windowProbeClass;
export function watchViewWindow(view, changed) {
    if (!api.NSView || !api.NativeClass || !view.addSubview)
        return () => { };
    if (!windowProbeClass) {
        class JoltWindowAttachment extends api.NSView {
            static {
                api.NativeClass(this);
            }
            viewDidMoveToWindow() {
                super.viewDidMoveToWindow();
                this.changed?.();
            }
        }
        windowProbeClass = JoltWindowAttachment;
    }
    const probe = windowProbeClass.new();
    probe.hidden = true;
    probe.changed = changed;
    view.addSubview(probe);
    return () => {
        probe.changed = undefined;
        probe.removeFromSuperview();
    };
}
let responder;
function trackingResponder() {
    if (!responder) {
        class JoltRegionTracking extends api.NSResponder {
            static {
                api.NativeClass(this);
            }
            mouseEntered(event) {
                this.move(event);
            }
            mouseMoved(event) {
                this.move(event);
            }
            mouseExited() {
                this.leave();
            }
        }
        responder = JoltRegionTracking;
    }
    return responder.new();
}
export function pointerSource(view) {
    return {
        subscribe(listener) {
            const owner = trackingResponder();
            owner.move = (event) => {
                const at = view.convertPointFromView(event.locationInWindow, null);
                const { origin, size } = view.bounds;
                if (!size.width || !size.height)
                    return listener(null);
                listener({
                    x: Math.max(-1, Math.min(1, (2 * (at.x - origin.x)) / size.width - 1)),
                    y: Math.max(-1, Math.min(1, (2 * (at.y - origin.y)) / size.height - 1)),
                });
            };
            owner.leave = () => listener(null);
            let inside = false;
            // Controls may handle mouseMoved: in their own responder chain. Observe
            // moves without consuming them so an NSButton keeps its native action.
            const monitor = api.NSEvent.addLocalMonitorForEventsMatchingMaskHandler(api.NSEventMask.MouseMoved | api.NSEventMask.LeftMouseDragged, (event) => {
                const point = view.convertPointFromView(event.locationInWindow, null);
                const bounds = view.bounds;
                const hit = event.windowNumber === view.window?.windowNumber &&
                    point.x >= bounds.origin.x &&
                    point.y >= bounds.origin.y &&
                    point.x < bounds.origin.x + bounds.size.width &&
                    point.y < bounds.origin.y + bounds.size.height;
                if (hit)
                    owner.move(event);
                else if (inside)
                    owner.leave();
                inside = hit;
                return event;
            });
            const flags = api.NSTrackingAreaOptions;
            const area = api.NSTrackingArea.alloc().initWithRectOptionsOwnerUserInfo(view.bounds, flags.MouseMoved |
                flags.MouseEnteredAndExited |
                flags.ActiveInKeyWindow |
                flags.InVisibleRect, owner, null);
            view.addTrackingArea(area);
            const center = api.NSNotificationCenter.defaultCenter;
            const resignation = center.addObserverForNameObjectQueueUsingBlock('NSWindowDidResignKeyNotification', view.window, null, () => listener(null));
            return () => {
                api.NSEvent.removeMonitor(monitor);
                view.removeTrackingArea(area);
                center.removeObserver(resignation);
                owner.move = owner.leave = () => { };
            };
        },
    };
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=appkit-region.js.map