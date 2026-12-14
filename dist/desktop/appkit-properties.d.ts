import { type Coordinate, type MapKitCamera, type ScenePose } from '../core/scene-geometry.js';
import type { Transition } from '../core/transition.js';
import type { DesktopValue } from './appkit-values.js';
type Definition<T> = {
    name: string;
    units: readonly string[];
    encode(value: T): readonly number[];
    decode(vector: readonly number[]): T;
    validate?(value: T): void;
    interpolate?(from: T, to: T, t: number): T;
    create(target: object): {
        read(): T;
        write(value: T): void;
        dispose?(): void;
    };
};
export declare function registerNativeProperty<T>(definition: Definition<T>): (target: object, view?: object) => {
    name: string;
    get(): T;
    set(v: T): void;
    animate(to: T, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    bind(source: DesktopValue, map: (n: number) => T): () => void;
    stop: () => void;
    dispose(): void;
};
export declare const mapKitCoordinate: (target: object, view?: object) => {
    name: string;
    get(): Coordinate;
    set(v: Coordinate): void;
    animate(to: Coordinate, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    bind(source: DesktopValue, map: (n: number) => Coordinate): () => void;
    stop: () => void;
    dispose(): void;
};
export declare const mapKitCamera: (target: object, view?: object) => {
    name: string;
    get(): MapKitCamera;
    set(v: MapKitCamera): void;
    animate(to: MapKitCamera, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    bind(source: DesktopValue, map: (n: number) => MapKitCamera): () => void;
    stop: () => void;
    dispose(): void;
};
export declare const sceneKitPose: (target: object, view?: object) => {
    name: string;
    get(): ScenePose;
    set(v: ScenePose): void;
    animate(to: ScenePose, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    bind(source: DesktopValue, map: (n: number) => ScenePose): () => void;
    stop: () => void;
    dispose(): void;
};
export declare const sceneKitFieldOfView: (target: object, view?: object) => {
    name: string;
    get(): number;
    set(v: number): void;
    animate(to: number, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    bind(source: DesktopValue, map: (n: number) => number): () => void;
    stop: () => void;
    dispose(): void;
};
export declare const sceneKitLightIntensity: (target: object, view?: object) => {
    name: string;
    get(): number;
    set(v: number): void;
    animate(to: number, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    bind(source: DesktopValue, map: (n: number) => number): () => void;
    stop: () => void;
    dispose(): void;
};
export declare const sceneKitMaterialTransparency: (target: object, view?: object) => {
    name: string;
    get(): number;
    set(v: number): void;
    animate(to: number, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    bind(source: DesktopValue, map: (n: number) => number): () => void;
    stop: () => void;
    dispose(): void;
};
export declare const sceneKitLightColor: (target: object, view?: object) => {
    name: string;
    get(): number;
    set(v: number): void;
    animate(to: number, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    bind(source: DesktopValue, map: (n: number) => number): () => void;
    stop: () => void;
    dispose(): void;
};
export declare const sceneKitMaterialDiffuse: (target: object, view?: object) => {
    name: string;
    get(): number;
    set(v: number): void;
    animate(to: number, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    bind(source: DesktopValue, map: (n: number) => number): () => void;
    stop: () => void;
    dispose(): void;
};
export declare const sceneKitMaterialEmission: (target: object, view?: object) => {
    name: string;
    get(): number;
    set(v: number): void;
    animate(to: number, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    bind(source: DesktopValue, map: (n: number) => number): () => void;
    stop: () => void;
    dispose(): void;
};
export declare function propertyGroup<const P extends Record<string, {
    get(): unknown;
}>>(properties: P): {
    get(): { [K in keyof P]: ReturnType<P[K]["get"]>; };
    set(values: { [K in keyof P]: ReturnType<P[K]["get"]>; }): void;
    animate(values: { [K in keyof P]: ReturnType<P[K]["get"]>; }, timing?: Transition): {
        finished: Promise<boolean>;
        pause: () => void;
        play: () => void;
        resume: () => void;
        suspend: () => void;
        stop: () => void;
        dispose: () => void;
    };
    stop: () => void;
    suspend(): void;
    resume(): void;
    dispose(): void;
};
export {};
//# sourceMappingURL=appkit-properties.d.ts.map