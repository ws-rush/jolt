import type { SpringParams } from '../core/spring.js';
import type { WebInteraction, Uses } from './interaction.js';
import type { PlatformHost } from './platform-host.js';
export type WebModalState = 'closed' | 'opening' | 'open' | 'dragging' | 'closing' | 'disposed';
export interface WebInteractiveModalOptions {
    /** Drag surface inside the dialog; interactive descendants retain their input. */
    handle?: HTMLElement;
    spring?: SpringParams;
    canBegin?: () => boolean;
    onState?: (state: WebModalState) => void;
    returnFocus?: HTMLElement;
}
export interface WebInteractiveModal extends WebInteraction {
    readonly state: WebModalState;
    open(): void;
    close(returnValue?: string): boolean;
    /** Roll back an interactive or requested dismissal. The dialog remains open. */
    cancel(): void;
}
export declare function createInteractiveModal(dialog: HTMLDialogElement, options: WebInteractiveModalOptions, host: PlatformHost & Uses<'bindLayer' | 'gestures'>): WebInteractiveModal;
//# sourceMappingURL=interactive-modal.d.ts.map