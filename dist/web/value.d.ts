import type { FrameScheduler } from './scheduler.js';
import { numericMap, type NumericMapOptions } from '../core/numeric-map.js';
import { type ScalarOperation, type ScalarOperations, type ScalarSample } from '../core/scalar.js';
import { type KeyframeProperty, type ColorProperty } from './properties.js';
export type { NumericMapOptions as WebMapOptions } from '../core/numeric-map.js';
export interface WebReadableValue extends ScalarOperations<WebReadableValue> {
    to(input: readonly number[], output: readonly number[], options?: NumericMapOptions): WebReadableValue;
    to(input: readonly number[], output: readonly string[], options?: NumericMapOptions): WebColorValue;
    get(): number;
    /** Units per second. A stopped/disposed value reports zero. */
    getVelocity(): number;
    /** Batched after frame writes. The initial value is not emitted automatically. */
    subscribe(listener: (value: number) => void): () => void;
    readonly disposed: boolean;
    dispose(): void;
}
export interface WebMotionValue extends WebReadableValue {
    /** Set an input immediately; rendering and subscribers coalesce into the next frame. */
    set(value: number): void;
}
export interface WebBinding {
    dispose(): void;
}
export interface WebColorValue {
    readonly type: 'color';
    get(): string;
    /** Colors have no scalar velocity; apply springValue before the color mapping. */
    getVelocity(): number;
    subscribe(listener: (value: string) => void): () => void;
    readonly disposed: boolean;
    dispose(): void;
}
export type WebBindings = Partial<Record<ColorProperty | 'borderColor', WebColorValue> & Record<Exclude<KeyframeProperty, ColorProperty | 'borderColor'>, WebReadableValue>>;
export declare function finite(value: number, name?: string): number;
/** Internal node, never returned directly from the public facade. */
export declare class NumericValue {
    readonly scheduler: FrameScheduler;
    protected readonly report: (error: unknown) => void;
    private readonly forget;
    readonly kind: 'number' | 'color';
    protected position: number;
    protected speed: number;
    protected time: number;
    protected ended: boolean;
    private listeners;
    private endings;
    private observers;
    private notified;
    private writer?;
    private notify;
    constructor(scheduler: FrameScheduler, initial: number, report: (error: unknown) => void, forget: () => void);
    get disposed(): boolean;
    get moving(): boolean;
    get depth(): number;
    activity(cache?: Map<NumericValue, boolean>): boolean;
    protected get demanded(): boolean;
    protected demandChanged(): void;
    get(): number;
    getVelocity(): number;
    sample(cache?: Map<NumericValue, ScalarSample>): ScalarSample;
    protected assert(): void;
    set(value: number): void;
    claimWriter(cancel: () => void): void;
    releaseWriter(cancel: () => void): void;
    writeSample(value: number, velocity: number): void;
    protected publish(value: number, velocity: number): void;
    /** Public samples can change on lifecycle boundaries without losing retained momentum. */
    protected changed(): void;
    listen(change: () => void, ending?: () => void): () => void;
    onDispose(ending: () => void): () => void;
    subscribe(listener: (value: number) => void): () => void;
    dispose(): void;
    readableHandle(): WebValueHandle;
    handle(): WebValueHandle & Pick<WebMotionValue, 'set'>;
}
export type WebValueHandle = Omit<WebReadableValue, 'to' | keyof ScalarOperations<WebReadableValue>>;
/** Multi-input reads stay lazy. All consumers see the final source samples in the write phase. */
export declare class ArithmeticValueNode extends NumericValue {
    private left;
    private readonly op;
    private right;
    private readonly maximum;
    private sources;
    private unlisten;
    private sourceEndings;
    private readonly level;
    constructor(left: NumericValue, op: ScalarOperation, right: NumericValue | number | undefined, maximum: number | undefined, report: (error: unknown) => void, forget: () => void);
    get depth(): number;
    get moving(): boolean;
    activity(cache?: Map<NumericValue, boolean>): boolean;
    sample(cache?: Map<NumericValue, ScalarSample>): ScalarSample;
    get(): number;
    getVelocity(): number;
    protected demandChanged(): void;
    dispose(): void;
}
/** Mutable input with an optional analytical playback reader; frame work follows demand. */
export declare class MotionInputNode extends NumericValue {
    private reader?;
    private wake?;
    get observed(): boolean;
    playback(reader?: () => {
        value: number;
        velocity: number;
        moving: boolean;
    }, wake?: () => void): void;
    get(): number;
    getVelocity(): number;
    get moving(): boolean;
    protected demandChanged(): void;
}
/** A numeric driver mapped through the same premultiplied OKLab mixer as native. */
export declare class ColorMappedNode extends NumericValue {
    private source;
    readonly kind = "color";
    private unsubscribe?;
    private readonly stopEnding;
    private readonly map;
    private readonly mixes;
    constructor(source: NumericValue, input: readonly number[], colors: readonly number[], options: NumericMapOptions | undefined, report: (error: unknown) => void, forget: () => void);
    get depth(): number;
    get moving(): boolean;
    activity(cache?: Map<NumericValue, boolean>): boolean;
    get(): number;
    getVelocity(): number;
    protected demandChanged(): void;
    colorHandle(): WebColorValue;
    dispose(): void;
}
/** Lazy reads, with dependency notifications only while a consumer needs updates. */
export declare class DerivedValueNode extends NumericValue {
    private source;
    private map;
    private unsubscribe?;
    private readonly stopEnding;
    private readonly level;
    constructor(source: NumericValue, map: ReturnType<typeof numericMap>, report: (error: unknown) => void, forget: () => void);
    get depth(): number;
    get mapping(): {
        source: NumericValue;
        map: {
            sample: (value: number) => {
                value: any;
                slope: number;
            };
            input: readonly number[];
            output: readonly number[];
            clamp: boolean;
        };
    };
    protected remap(map: ReturnType<typeof numericMap>): void;
    get moving(): boolean;
    activity(cache?: Map<NumericValue, boolean>): boolean;
    sample(cache?: Map<NumericValue, ScalarSample>): ScalarSample;
    get(): number;
    getVelocity(): number;
    protected demandChanged(): void;
    dispose(): void;
}
//# sourceMappingURL=value.d.ts.map