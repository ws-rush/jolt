import { type ScalarOperation, type ScalarSample } from './scalar.js';
/** Topologically ordered, immutable instructions. References always point backwards. */
export type ScalarInstruction = {
    op: 'input';
    a: number;
} | {
    op: 'constant';
    value: number;
} | {
    op: 'map';
    a: number;
    input: readonly number[];
    output: readonly number[];
    clamp: boolean;
} | {
    op: ScalarOperation;
    a: number;
    b?: number;
    maximum?: number;
};
export declare function scalarProgram(program: readonly ScalarInstruction[], inputs: number): (sources: readonly ScalarSample[]) => ScalarSample;
//# sourceMappingURL=scalar-program.d.ts.map