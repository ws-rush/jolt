import { type Transition } from '../core/transition.js';
import { type NumericMapOptions } from '../core/numeric-map.js';
import { type SpringParams } from '../core/spring.js';
import type { DesktopMotion, DesktopProperty } from './finite.js';
interface Sample {
    get(): number;
    getVelocity(): number;
    subscribe(listener: (value: number) => void): () => void;
}
interface AppKitValueOptions {
    view?: object;
    reducedMotion?: 'user' | 'always' | 'never';
}
export interface DesktopValue extends Sample {
    to(input: readonly number[], output: readonly number[], options?: NumericMapOptions): DesktopValue;
}
export declare function motionValue(initial?: number, options?: AppKitValueOptions): {
    get(): number;
    getVelocity(): number;
    subscribe(listener: (value: number) => void): () => void;
    to(input: readonly number[], output: readonly number[], options?: NumericMapOptions): DesktopValue;
    set(next: number): void;
    animateTo(next: number, transition?: Transition): {
        finished: Promise<boolean>;
        stop: () => void;
    };
    springTo(next: number, config?: SpringParams): {
        finished: Promise<boolean>;
        stop: () => void;
    };
    decay(speed: number, { friction, bounds, }?: {
        friction?: number;
        bounds?: readonly [number, number];
    }): {
        finished: Promise<boolean>;
        stop: () => void;
    };
    holdActivity(): () => void;
    stop: () => void;
    suspend(): void;
    resume(): void;
    dispose(): void;
};
export declare function springValue(source: DesktopValue, options?: SpringParams & AppKitValueOptions): {
    get(): number;
    getVelocity(): number;
    subscribe(listener: (value: number) => void): () => void;
    to(input: readonly number[], output: readonly number[], options?: NumericMapOptions): DesktopValue;
    set(next: number): void;
    animateTo(next: number, transition?: Transition): {
        finished: Promise<boolean>;
        stop: () => void;
    };
    springTo(next: number, config?: SpringParams): {
        finished: Promise<boolean>;
        stop: () => void;
    };
    decay(speed: number, { friction, bounds, }?: {
        friction?: number;
        bounds?: readonly [number, number];
    }): {
        finished: Promise<boolean>;
        stop: () => void;
    };
    holdActivity(): () => void;
    stop: () => void;
    suspend(): void;
    resume(): void;
    dispose(): void;
};
export declare function bind(owner: DesktopMotion, bindings: Partial<Record<DesktopProperty | 'scale', DesktopValue>>): () => void;
export {};
//# sourceMappingURL=appkit-values.d.ts.map