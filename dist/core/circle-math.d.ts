/** Fixed 240 Hz circle kernel. Kept in parity with the compiled iOS/Android kernels. */
export declare const CIRCLE_DT: number;
export declare const CIRCLE_SPEED = 1200;
export declare class CircleAttachment {
    enabled: boolean;
    u: number;
    v: number;
    length: number;
    stiffness: number;
    damping: number;
}
export declare class CircleSnap {
    count: number;
    index: number;
    previousIndex: number;
    active: boolean;
    previousActive: boolean;
    u: number[];
    v: number[];
    stiffness: number;
    damping: number;
    projection: number;
}
export declare class CircleBody {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    m: number;
    tx: number;
    ty: number;
    ax: number;
    ay: number;
    releaseX: number;
    releaseY: number;
    releaseVX: number;
    releaseVY: number;
    released: boolean;
    held: boolean;
    supported: boolean;
    linked: boolean;
    springAX: number;
    springAY: number;
    attachment: CircleAttachment;
    drag: CircleAttachment;
    snap: CircleSnap;
}
export declare class CircleSpring {
    enabled: boolean;
    a: number;
    b: number;
    length: number;
    stiffness: number;
    damping: number;
}
export declare const circleClamp: (v: number, lo: number, hi: number) => number;
export declare function limitCircle(b: CircleBody): void;
export declare class CircleMath {
    readonly bodies: CircleBody[];
    readonly springs: CircleSpring[];
    width: number;
    height: number;
    gx: number;
    gy: number;
    restitution: number;
    damping: number;
    quiet: number;
    steps: number;
    contacts: number;
    sleeping: boolean;
    constructor(count: number);
    wake(): void;
    fits(width: number, height: number): boolean;
    private bodySprings;
    private bodySpringDamping;
    private walls;
    solveContacts(impulse: boolean, iterations: number): void;
    snapX(b: CircleBody, index: number): number;
    snapY(b: CircleBody, index: number): number;
    attach(index: number, enabled: boolean, x: number, y: number, length: number, stiffness: number, damping: number): void;
    snapTo(index: number, target: number): void;
    cancel(index: number): void;
    private targetClear;
    step(): void;
    drag(index: number, x: number, y: number): void;
    release(index: number, vx: number, vy: number): void;
    resize(width: number, height: number): void;
}
//# sourceMappingURL=circle-math.d.ts.map