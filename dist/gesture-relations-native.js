import { isIOS } from '@nativescript/core';
import { forgetGestureEndpoint, registerGestureEndpoints, } from './core/gesture-relations.js';
const nativeBrand = Symbol('Jolt native gesture endpoint');
class NativeEndpoint {
    native;
    owner;
    links = new Set();
    constructor(native, owner) {
        this.native = native;
        this.owner = owner;
    }
    get disposed() {
        return this.owner.disposed || (!isIOS && this.native.isDisposed());
    }
    get active() {
        return isIOS
            ? this.native.numberOfTouches > 0
            : this.native.isActive();
    }
    connect(other, kind) {
        if (!(other instanceof NativeEndpoint)) {
            // Endpoints from another copy of this module carry the same brand.
            if (!other[nativeBrand])
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gesture runtimes must match.' : joltErrorCode("JKXG877"));
        }
        const peer = other;
        const link = isIOS
            ? JoltGestureLink.connectOtherRelation(this.native, peer.native, kind)
            : this.native.connect(peer.native, kind);
        let released = false;
        const release = () => {
            if (released)
                return;
            released = true;
            this.links.delete(release);
            peer.links.delete(release);
            link.dispose();
        };
        this.links.add(release);
        peer.links.add(release);
        return release;
    }
    [nativeBrand] = true;
}
export function nativeGestureEndpoints(resolve) {
    const owner = { disposed: false };
    const cache = new Map();
    return {
        endpoint(kind = 'pan') {
            if (owner.disposed)
                throw new Error(process.env.NODE_ENV !== 'production' ? 'Gesture recognizer was disposed.' : joltErrorCode("JOQMNMW"));
            if (!cache.has(kind)) {
                const native = resolve(kind);
                if (!native)
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? `This controller does not enable ${kind}.` : joltErrorCode("JJZELE8"));
                cache.set(kind, new NativeEndpoint(native, owner));
            }
            return cache.get(kind);
        },
        dispose() {
            owner.disposed = true;
            for (const peer of cache.values()) {
                for (const release of [...peer.links])
                    release();
                if (isIOS)
                    JoltGestureLink.detach(peer.native);
                forgetGestureEndpoint(peer);
            }
            cache.clear();
        },
    };
}
/** Optional entry for an app-owned UIKit recognizer or Android Jolt GesturePeer.
 * Disposing removes Jolt relationships; the application retains native ownership. */
export function nativeGestureRecognizer(native, kind = 'pan') {
    if (!native ||
        (isIOS
            ? !(native instanceof UIGestureRecognizer)
            : typeof native.connect !== 'function'))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Expected an app-owned native recognizer.' : joltErrorCode("JVLUS92"));
    const peers = nativeGestureEndpoints((requested) => requested === kind ? native : null);
    let disposed = false;
    const handle = {
        get disposed() {
            return disposed;
        },
        dispose() {
            if (!disposed) {
                disposed = true;
                peers.dispose();
                unregister();
            }
        },
    };
    const unregister = registerGestureEndpoints(handle, (requested = kind) => peers.endpoint(requested));
    return handle;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=gesture-relations-native.js.map