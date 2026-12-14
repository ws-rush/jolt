/** Relationships apply to recognizers, not to animation/property ownership. */
export type GestureRelationKind = 'simultaneous' | 'waitFor' | 'block';
export type GestureRecognizerKind = 'pan' | 'pinch' | 'rotate' | 'tap' | 'longPress';
export interface GestureRelation {
    gesture: object;
    other: object;
    relation: GestureRelationKind;
    kind?: GestureRecognizerKind;
    otherKind?: GestureRecognizerKind;
}
export interface GestureRelations {
    readonly disposed: boolean;
    dispose(): void;
}
export interface GestureEndpoint {
    readonly disposed: boolean;
    readonly active: boolean;
    connect(other: GestureEndpoint, kind: GestureRelationKind): () => void;
}
export declare function forgetGestureEndpoint(endpoint: GestureEndpoint): void;
export declare function registerGestureEndpoints(controller: object, resolve: (kind?: GestureRecognizerKind) => GestureEndpoint): () => void;
export declare function gestureEndpoint(controller: object | undefined, kind?: GestureRecognizerKind): GestureEndpoint;
/** Declare between mounted controllers. No relationships are changed during a contact. */
export declare function gestureRelations(relations: readonly GestureRelation[]): GestureRelations;
/** Browser arbitration. Native adapters execute the same directed failure policy in platform code. */
export declare class GestureArbiter implements GestureEndpoint {
    private readonly cancelInput;
    private readonly coordinate?;
    disposed: boolean;
    private phase;
    private contact;
    private ready?;
    private links;
    private releaseCoordination?;
    constructor(cancelInput: () => void, coordinate?: (() => () => void) | undefined);
    private refreshCoordination;
    get active(): boolean;
    get coordinated(): boolean;
    connect(other: GestureEndpoint, kind: GestureRelationKind): () => void;
    begin(contact: number): void;
    request(ready: () => void): boolean;
    private resolve;
    fail(): void;
    finish(): void;
    private reject;
    dispose(): void;
}
//# sourceMappingURL=gesture-relations.d.ts.map