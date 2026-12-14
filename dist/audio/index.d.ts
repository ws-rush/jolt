import { type AudioCueOptions } from '../core/audio.js';
export type { AudioCue, AudioPlayback } from '../core/audio.js';
export interface NativeAudioCueOptions extends AudioCueOptions {
    /** Ambient respects the silent switch. Application leaves the audio session to its owner. */
    iosSession?: 'ambient' | 'application';
}
/** Preload a bundled/local one-shot. Native playback owns the clock; no JS frame polling. */
export declare function audioCue(file: string, options?: NativeAudioCueOptions): import("./index.js").AudioCue;
//# sourceMappingURL=index.d.ts.map