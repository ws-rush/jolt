import { numericMap } from './numeric-map.js';
import { scalarSample } from './scalar.js';
export function scalarProgram(program, inputs) {
    if (!program.length || program.length > 1024)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A scalar program needs 1–1024 nodes.' : joltErrorCode("J0PV169"));
    const maps = program.map((node, index) => {
        if (node.op === 'constant') {
            if (!Number.isFinite(node.value))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A scalar constant must be finite.' : joltErrorCode("J80233P"));
        }
        else if (!Number.isInteger(node.a) ||
            node.a < 0 ||
            node.a >= (node.op === 'input' ? inputs : index)) {
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A scalar graph must be acyclic and reference existing inputs.' : joltErrorCode("J3RARGE"));
        }
        if ('b' in node &&
            node.b !== undefined &&
            (!Number.isInteger(node.b) || node.b < 0 || node.b >= index))
            throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A scalar graph must reference earlier nodes.' : joltErrorCode("J7PFH0P"));
        return node.op === 'map'
            ? numericMap(node.input, node.output, { clamp: node.clamp })
            : undefined;
    });
    const slots = program.map(() => ({ value: 0, velocity: 0 }));
    return (sources) => {
        for (let i = 0; i < program.length; i++) {
            const node = program[i];
            if (node.op === 'constant')
                slots[i] = { value: node.value, velocity: 0 };
            else if (node.op === 'input')
                slots[i] = sources[node.a];
            else {
                const a = slots[node.a];
                if (node.op === 'map') {
                    const mapped = maps[i].sample(a.value);
                    slots[i] = { value: mapped.value, velocity: mapped.slope * a.velocity };
                }
                else {
                    const b = node.b === undefined ? undefined : slots[node.b];
                    slots[i] = scalarSample(node.op, a.value, a.velocity, b?.value, b?.velocity, node.maximum);
                }
            }
        }
        return slots.at(-1);
    };
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=scalar-program.js.map