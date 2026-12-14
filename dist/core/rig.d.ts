export declare const rigChannels: readonly ["x", "y", "scaleX", "scaleY", "rotate"];
export type RigChannel = (typeof rigChannels)[number];
export type RigTransform = Partial<Record<RigChannel, number>>;
export interface RigPart {
    parent?: string;
    /** Fractions of the part's border-box size. */
    pivot?: {
        x: number;
        y: number;
    };
    rest?: RigTransform;
    /** Degrees; the entire sampled rotation, including spring overshoot, is bounded. */
    rotation?: readonly [number, number];
}
export interface RigSocket {
    part: string;
    /** Local logical units (native DIPs / CSS pixels), or fractions when relative. */
    x: number;
    y: number;
    units?: 'dip' | 'relative';
}
export interface RigDefinition {
    parts: Record<string, RigPart>;
    poses: Record<string, Record<string, RigTransform>>;
    sockets?: Record<string, RigSocket>;
}
export declare const shortestRigAngle: (angle: number) => number;
export interface RigPoseLayer {
    pose: Record<string, RigTransform>;
    weight: number;
}
export declare function resolveRigDefinition(definition: RigDefinition): {
    parts: Map<string, {
        pivot: {
            x: number;
            y: number;
        } | undefined;
        rest: {
            x?: number | undefined;
            y?: number | undefined;
            rotate?: number | undefined;
            scaleX?: number | undefined;
            scaleY?: number | undefined;
        };
        rotation: [number, number] | undefined;
        parent?: string;
    }>;
    poses: Map<string, {
        [k: string]: {
            x?: number | undefined;
            y?: number | undefined;
            rotate?: number | undefined;
            scaleX?: number | undefined;
            scaleY?: number | undefined;
        };
    }>;
    sockets: Map<string, {
        part: string;
        /** Local logical units (native DIPs / CSS pixels), or fractions when relative. */
        x: number;
        y: number;
        units?: "dip" | "relative";
    }>;
    used: Map<string, Set<"x" | "y" | "rotate" | "scaleX" | "scaleY">>;
    select: (layers: readonly {
        pose: string;
        weight: number;
    }[]) => RigPoseLayer[];
};
export declare function rigDestination(part: RigPart, name: string, property: RigChannel, rest: number, current: number, selected: readonly RigPoseLayer[]): number;
//# sourceMappingURL=rig.d.ts.map