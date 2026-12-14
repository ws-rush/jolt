import { type Track } from '../core/track.js';
import { type Transition, type SpringName } from '../core/transition.js';
import type { EffectHost } from './effect.js';
import type { WebAnimation } from './public.js';
/** An explicitly integrated JS renderer property. Writes run on the browser main thread. */
export interface WebPropertyDefinition<T> {
    name: string;
    units: readonly string[];
    spatial?: boolean;
    read(target: object): T;
    write(target: object, value: T): void;
    alive?(target: object): boolean;
    encode(value: T): readonly number[];
    decode(value: readonly number[]): T;
    validate?(value: T): void;
    interpolate?(from: T, to: T, fraction: number): T;
}
export interface WebProperty<T> {
    readonly name: string;
    readonly disposed: boolean;
    get(): T;
    set(value: T): void;
    animate(value: T, options?: Transition | SpringName): WebAnimation;
    stop(): void;
    dispose(): void;
}
export type WebGroupValues<P extends Record<string, WebProperty<any>>> = {
    [K in keyof P]: ReturnType<P[K]['get']>;
};
export interface WebPropertyGroup<P extends Record<string, WebProperty<any>>> {
    readonly disposed: boolean;
    readonly suspended: boolean;
    get(): WebGroupValues<P>;
    set(values: WebGroupValues<P>): void;
    animate(values: WebGroupValues<P>, options?: Transition | SpringName): WebAnimation;
    stop(): void;
    suspend(): void;
    resume(): void;
    dispose(): void;
}
interface Owner {
    handle?: WebAnimation;
    stop(): void;
    velocity(): readonly number[];
}
interface Plan {
    components: number;
    member: PropertyTarget<any>;
    track: Track;
    value(elapsed: number): readonly number[];
    final: readonly number[];
}
export declare class PropertyTarget<T> implements WebProperty<T> {
    private target;
    host: EffectHost | undefined;
    private forget;
    readonly name: string;
    private ended;
    private own;
    private schema;
    constructor(target: object | undefined, definition: WebPropertyDefinition<T>, host: EffectHost | undefined, forget: () => void);
    get disposed(): boolean;
    get spatial(): boolean;
    identity(): object;
    alive(): void;
    vector(value: T): readonly number[];
    get(): T;
    write(value: readonly number[]): void;
    owner(): Owner | undefined;
    claim(owner: Owner): void;
    release(owner: Owner): void;
    set(value: T): void;
    prepare(to: T, options: Transition | SpringName): Plan;
    animate(value: T, options?: Transition | SpringName): PropertyAnimation;
    stop(): void;
    dispose(): void;
}
/** One browser scheduler task and one clock for a fully prepared group. */
declare class PropertyAnimation implements WebAnimation {
    private plans;
    private host;
    readonly ready: Promise<void>;
    readonly finished: Promise<boolean>;
    readonly duration: number;
    private resolve;
    private clock;
    private notify;
    private ended;
    private held;
    private completed;
    private cancelTimer?;
    private off;
    private owners;
    private task;
    constructor(plans: Plan[], host: EffectHost | undefined);
    private time;
    get paused(): boolean;
    get progress(): number;
    set progress(value: number);
    private paint;
    private sync;
    private finish;
    stop(): void;
    pause(): void;
    play(): void;
    then<A = boolean, B = never>(fulfilled?: ((value: boolean) => A | PromiseLike<A>) | null, rejected?: ((error: unknown) => B | PromiseLike<B>) | null): Promise<A | B>;
}
export declare function createPropertyGroup<const P extends Record<string, WebProperty<any>>>(properties: P, host: EffectHost | undefined, forget: () => void): WebPropertyGroup<P>;
export {};
//# sourceMappingURL=property.d.ts.map