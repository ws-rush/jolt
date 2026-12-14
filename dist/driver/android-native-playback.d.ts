import type { Track } from '../track.js';
import type { AndroidPlayback } from './android-playback.js';
type Playback = typeof org.rafaelaugusto.jolt.KeyframePlayback;
/** The native playback class, once the app binary includes it. */
export declare function playbackClass(): Playback | undefined;
export declare function nativePlayback(native: Playback, nativeView: android.view.View, property: android.util.Property<android.view.View, java.lang.Float>, track: Track, scale: number, onEnd: () => void, fade: () => (() => void) | undefined): AndroidPlayback;
/** A timer that follows the animator duration scale, with one native call. */
export declare function nativeMarker(native: Playback, ms: number, callback: () => void): () => void;
export {};
//# sourceMappingURL=android-native-playback.d.ts.map