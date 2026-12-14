import type { DesktopMotion, DesktopTransition, DesktopValues } from './finite.js';
interface InteractionOptions {
    pressed?: DesktopValues;
    hover?: DesktopValues;
    transition?: DesktopTransition;
}
export declare function interactionSurface(owner: DesktopMotion, options?: InteractionOptions): {
    dispose: () => void;
    readonly pressed: boolean;
    readonly hovered: boolean;
};
export declare function press(owner: DesktopMotion, pressed?: DesktopValues, transition?: DesktopTransition): () => void;
export {};
//# sourceMappingURL=appkit-interaction.d.ts.map