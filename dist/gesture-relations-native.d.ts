import { type GestureEndpoint, type GestureRecognizerKind } from './core/gesture-relations.js';
interface AndroidPeer {
    isActive(): boolean;
    isDisposed(): boolean;
    connect(other: AndroidPeer, kind: string): {
        dispose(): void;
    };
}
export declare function nativeGestureEndpoints(resolve: (kind: GestureRecognizerKind) => UIGestureRecognizer | AndroidPeer | null): {
    endpoint(kind?: GestureRecognizerKind): GestureEndpoint;
    dispose(): void;
};
/** Optional entry for an app-owned UIKit recognizer or Android Jolt GesturePeer.
 * Disposing removes Jolt relationships; the application retains native ownership. */
export declare function nativeGestureRecognizer(native: object, kind?: GestureRecognizerKind): {
    readonly disposed: boolean;
    dispose(): void;
};
export {};
//# sourceMappingURL=gesture-relations-native.d.ts.map