import type { View } from '@nativescript/core';
import { type Property } from './properties.js';
import type { Track } from './track.js';
import { type LiveInput } from './live-spring-driver.js';
import { MixHandle } from './mixes.js';
export declare function mixFor(view: View, property: Property): Mix;
export declare const createMix: (view: View, property: Property) => Mix;
/** One property of one view: a base and named layers, played natively as one composite track. */
export declare class Mix {
    readonly view: View;
    readonly property: Property;
    private live;
    private composer;
    private readonly rests;
    private readonly channels;
    private native;
    private generation;
    constructor(view: View, property: Property);
    rest(key: string): number;
    attachLive(base: {
        read(): number;
        layers(inputs: readonly LiveInput[]): void;
    }): () => void;
    setRest(key: string, value: number): void;
    adopt(key: string, track: Track, startedAt: number, onEnd: (finished: boolean) => void): MixHandle;
    elapsed(key: string, now?: number): number;
    control(key: string, position: number, paused: boolean): void;
    /**
     * A channel leaves: replaced, stopped or done. A stopped layer takes its contribution
     * with it; anything else rests where it is.
     */
    detach(key: string, stopped: boolean): void;
    /** Everything stops: what is on screen becomes the base, and layers are cleared. */
    freeze(): void;
    /** The composed value on screen at `time`. */
    value(time?: number): number;
    private part;
    private schedule;
    /** Every channel and rest as a native layer; the base is one of them unless something else owns it. */
    private inputs;
    /** Samples the composition from now and plays it as one native track. */
    private compose;
    /** Endless layers with no common period play on a native composer instead of rolling windows. */
    private composeNatively;
    private release;
    private dissolve;
}
//# sourceMappingURL=mixer.d.ts.map