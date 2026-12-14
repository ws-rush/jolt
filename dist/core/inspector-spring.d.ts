import type { SpringParams } from './spring.js';
export type InspectorSpring = {
    duration: number;
    bounce: number;
} | {
    stiffness: number;
    damping: number;
    mass: number;
};
/** A fresh plain configuration, usable unchanged after an application restart. */
export declare function inspectorSpring(value: InspectorSpring): SpringParams & {
    type: 'spring';
};
export declare function springCode(options: {
    target?: string;
    to: number;
    spring: InspectorSpring;
}): string;
//# sourceMappingURL=inspector-spring.d.ts.map