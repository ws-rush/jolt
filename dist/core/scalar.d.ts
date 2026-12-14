/** Portable scalar algebra. Velocities are units/second; angles passed to sin/cos are radians. */
export type ScalarOperation = 'add' | 'sub' | 'mul' | 'div' | 'min' | 'max' | 'clamp' | 'abs' | 'sin' | 'cos' | 'velocity';
export interface ScalarOperations<T> {
    add(value: T | number): T;
    sub(value: T | number): T;
    mul(value: T | number): T;
    div(value: T | number): T;
    min(value: T | number): T;
    max(value: T | number): T;
    clamp(minimum: number, maximum: number): T;
    abs(): T;
    sin(): T;
    cos(): T;
    velocity(): T;
}
export interface ScalarSample {
    value: number;
    velocity: number;
}
/** Invalid arithmetic settles to zero, never NaN/Infinity in a native property. */
export declare function scalarSample(op: ScalarOperation, a: number, av: number, b?: number, bv?: number, c?: number): ScalarSample;
export declare function scalarBounds(minimum: number, maximum: number): void;
/** Adapters validate identity/lifecycle; this factory keeps the public vocabulary shared. */
export declare function scalarOperations<T>(make: (op: ScalarOperation, operand?: T | number, maximum?: number) => T): ScalarOperations<T>;
//# sourceMappingURL=scalar.d.ts.map