import { type CubicBezier, type Easing, type EasingName } from './easing.js';
import type { Haptic } from './haptic.js';
import { presets } from './presets.js';
import { type ScalarInstruction } from './scalar-program.js';
import type { SequencePosition } from './sequence.js';
import { type SpringName, type Transition } from './transition.js';
export declare const descriptionVersion = 1;
/**
 * A number supplied when the description is used: a theme token, a measured size.
 * The value is `parameter × scale + offset`, then clamped to `min` and `max`.
 */
export interface ParameterRef {
    param: string;
    scale?: number;
    offset?: number;
    min?: number;
    max?: number;
}
export type Amount = number | ParameterRef;
/** A built-in name, cubic-bezier control points, or evenly spaced samples from 0 to 1. */
export type EasingDescription = EasingName | CubicBezier | {
    samples: readonly number[];
};
export interface TimingDescription {
    delay?: Amount;
    repeat?: number | 'infinite';
    repeatType?: 'loop' | 'reverse';
    repeatDelay?: Amount | readonly [Amount, Amount];
}
/** The serializable form of `Transition`: the same keys, without callbacks or `Infinity`. */
export interface CurveDescription extends TimingDescription {
    type?: 'tween' | 'spring' | 'gravity';
    duration?: Amount;
    ease?: EasingDescription | readonly EasingDescription[];
    times?: readonly number[];
    easeTrack?: boolean;
    stiffness?: Amount;
    damping?: Amount;
    mass?: Amount;
    bounce?: Amount;
    velocity?: Amount;
    acceleration?: Amount;
    restitution?: Amount;
}
/** A curve, the id of one in the document's `curves`, or a built-in spring name. */
export type CurveRef = CurveDescription | string;
export type KeyframeDescription = number | string | null | ParameterRef;
export interface StaggerDescription {
    each: Amount;
    from?: 'first' | 'last' | 'center' | number;
}
export interface MotionDescription {
    keyframes: Readonly<Record<string, KeyframeDescription | readonly KeyframeDescription[]>>;
    path?: string;
    orient?: boolean;
    transition?: CurveRef;
    /** Per-property curves or timing, merged over `transition` like `animate()` options. */
    properties?: Readonly<Record<string, CurveRef>>;
    stagger?: Amount | StaggerDescription;
    relative?: boolean;
    layer?: string;
    haptic?: Haptic;
}
export type SequenceStepDescription = {
    target: string;
    motion: string | MotionDescription;
    at?: SequencePosition;
} | {
    cue: string;
    at?: SequencePosition;
};
export interface SequenceDescription {
    steps: readonly SequenceStepDescription[];
}
export type InputDescription = {
    kind: 'pan';
    target: string;
    handle?: string;
    axis?: 'x' | 'y' | 'both';
} | {
    kind: 'press';
    target: string;
} | {
    kind: 'pinch';
    target: string;
} | {
    kind: 'rotate';
    target: string;
} | {
    kind: 'scroll';
    source: string;
    axis?: 'x' | 'y';
};
export declare const inputChannels: {
    readonly pan: readonly ["x", "y", "velocityX", "velocityY", "active", "pointerX", "pointerY"];
    readonly press: readonly ["pressed"];
    readonly pinch: readonly ["scale", "velocity", "active"];
    readonly rotate: readonly ["rotation", "velocity", "active"];
    readonly scroll: readonly ["offset", "velocity"];
};
/** `input.channel` for an input, or the name of a value. */
export type ValueRef = string;
export interface ReleaseDescription {
    /** Settle at the stop closest to where the release velocity would carry the value. */
    snap?: readonly Amount[];
    /** Decay friction per millisecond used to project the landing point. */
    friction?: Amount;
    spring?: CurveRef;
    /**
     * Leave toward `to` and emit `event` past a distance or above a speed. A pair is
     * `[toward smaller values, toward larger values]`, following the release direction.
     */
    dismiss?: {
        to: Amount | readonly [Amount, Amount];
        distance?: Amount;
        velocity?: Amount;
        event: string;
    };
}
export type ValueNodeDescription = {
    kind: 'drag';
    /** A pan, pinch or rotate input. A pinch multiplies the value; a rotate adds degrees. */
    input: string;
    /** The pan axis the value follows; pinch and rotate inputs have none. */
    axis?: 'x' | 'y';
    /**
     * `pointer` moves the value to where a contact lands on the pan view along `axis`,
     * then follows the pointer from there. The default keeps the value and adds movement.
     */
    start?: 'value' | 'pointer';
    initial?: Amount;
    bounds?: readonly [Amount, Amount];
    rubberband?: Amount;
    release?: ReleaseDescription;
} | {
    kind: 'spring';
    follow: ValueRef;
    spring: CurveRef;
    initial?: Amount;
} | {
    kind: 'program';
    inputs: readonly ValueRef[];
    program: readonly ScalarInstruction[];
};
export interface MappingDescription {
    input: readonly Amount[];
    output: readonly Amount[];
    clamp?: boolean;
}
export interface BindingDescription {
    target: string;
    property: string;
    value: ValueRef;
    map?: MappingDescription;
}
/**
 * A crossing fires whenever a value passes an amount. `release` fires once when a contact lets
 * go of a drag value, with the stop it springs to; `settle` fires once when the value comes to
 * rest after a release, an app-set target or a cancel, with where it rests.
 */
export type EventDescription = {
    value: ValueRef;
    crosses: Amount;
    direction?: 'up' | 'down' | 'any';
} | {
    value: ValueRef;
    on: 'release' | 'settle';
};
/** Inputs drive values, values drive view properties; only declared events reach the app. */
export interface InteractionDescription {
    inputs: Readonly<Record<string, InputDescription>>;
    values?: Readonly<Record<string, ValueNodeDescription>>;
    bindings: readonly BindingDescription[];
    events?: Readonly<Record<string, EventDescription>>;
}
export interface MotionDocument {
    version: typeof descriptionVersion;
    /** Every parameter the document uses, with its default; `null` must be supplied. */
    parameters?: Readonly<Record<string, number | null>>;
    curves?: Readonly<Record<string, CurveDescription>>;
    motions?: Readonly<Record<string, MotionDescription>>;
    sequences?: Readonly<Record<string, SequenceDescription>>;
    interactions?: Readonly<Record<string, InteractionDescription>>;
}
export declare const portableProperties: readonly ["opacity", "x", "y", "scale", "scaleX", "scaleY", "rotate", "rotateX", "rotateY", "backgroundColor", "borderColor", "color", "borderRadius", "borderWidth"];
export type PortableProperty = (typeof portableProperties)[number];
export type DescriptionPlatform = 'ios' | 'android' | 'web';
/** The platforms a keyframe property plays on, or undefined when none knows it. */
export declare function propertyPlatforms(property: string): readonly DescriptionPlatform[] | undefined;
export interface DescriptionIssue {
    path: string;
    message: string;
}
/** Every problem in a document, with the path to it; an empty list means it is valid. */
export declare function validateDocument(document: unknown, options?: {
    platform?: DescriptionPlatform;
}): DescriptionIssue[];
export declare function assertDocument(document: unknown, options?: {
    platform?: DescriptionPlatform;
}): asserts document is MotionDocument;
/** The parameters a description refers to. With none, it is fully known at build time. */
export declare function parametersOf(value: unknown, found?: Set<string>): Set<string>;
type Resolved<T> = T extends ParameterRef ? number : T extends readonly (infer U)[] ? Resolved<U>[] : T extends object ? {
    [K in keyof T]: Resolved<T[K]>;
} : T;
/** Replaces every parameter with its number. `parameters` falls back to the document defaults. */
export declare function resolveParameters<T>(value: T, parameters: Readonly<Record<string, number>>, defaults?: Readonly<Record<string, number | null>>): Resolved<T>;
export declare function describeEasing(easing: Easing): EasingDescription;
export declare function easingFromDescription(easing: EasingDescription): Easing;
export declare function describeTransition(transition: Transition): CurveDescription;
/** Splits `animate()` keyframes and options into a description. Throws on callbacks. */
export declare function describeMotion(keyframes: Readonly<Record<string, unknown>>, options?: Readonly<Record<string, unknown>> | SpringName): MotionDescription;
/** The `animate(target, keyframes, options)` arguments a description stands for. */
export declare function motionArguments(motion: MotionDescription, document?: MotionDocument): {
    keyframes: Record<string, number | string | null | (number | string | null)[]>;
    options?: Record<string, unknown> | SpringName;
};
export type PresetName = keyof typeof presets;
export declare function describePreset(name: PresetName): MotionDescription;
export {};
//# sourceMappingURL=description.d.ts.map