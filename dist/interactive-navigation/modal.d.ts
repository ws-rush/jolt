import { type NavigationTransition } from '@nativescript/core';
import { springs, type Spring } from '../transition.js';
export type InteractiveModalState = 'ready' | 'presenting' | 'idle' | 'dragging' | 'finishing' | 'cancelling' | 'closed' | 'disposed';
export interface InteractiveModalEvent {
    state: InteractiveModalState;
    outcome?: 'completed' | 'cancelled';
    /** Modal heights per second; supplied only at release. */
    release?: Readonly<{
        progress: number;
        velocity: number;
    }>;
}
export interface InteractiveModalOptions {
    spring?: keyof typeof springs | Pick<Spring, 'duration' | 'bounce' | 'stiffness' | 'damping' | 'mass'>;
    /** Synchronous gesture gate. Core's cancelable:false is also respected. */
    canBegin?: () => boolean;
    /** Boundaries only; gesture updates and settling execute in Objective-C. */
    onState?: (event: InteractiveModalEvent) => void;
}
export interface InteractiveModal {
    readonly supported: boolean;
    /** Use for one Core showModal / NativeScript-Vue $showModal presentation. */
    readonly transition: NavigationTransition | undefined;
    readonly state: InteractiveModalState;
    /** Close once, forwarding Core's callback arguments. Queues during opening. */
    close(...args: unknown[]): boolean;
    /** Roll back a held drag; an already committed release finishes normally. */
    cancel(): void;
    /** Detach without closing the modal. Core closeModal remains available. */
    dispose(): void;
}
/** A full-window iOS modal transition using NativeScript's modal owner/delegate. */
export declare function interactiveModal(options?: InteractiveModalOptions): InteractiveModal;
//# sourceMappingURL=modal.d.ts.map