import { presets } from '../core/presets.js';
import { type SpringName } from '../core/transition.js';
import type { PresetRecipe } from '../core/preset-recipe.js';
import { type LayoutExit } from '../core/layout-exit.js';
import type { DesktopAnimation, DesktopMotion, DesktopProperty, DesktopTransition as BaseTransition, DesktopValues } from './finite.js';
import { type LayerProperty } from './appkit-layer.js';
import type { finiteMotion } from './finite.js';
type DesktopTransition = BaseTransition & {
    haptic?: import('../core/haptic.js').HapticStyle | false;
};
type LayerOwner = ReturnType<typeof finiteMotion<object, LayerProperty>>;
type Preset = keyof typeof presets | PresetRecipe;
export declare function presetPlayback(owner: LayerOwner): {
    (preset: Preset, transition?: DesktopTransition): DesktopAnimation;
    (values: DesktopValues<LayerProperty>, transition?: DesktopTransition | SpringName): DesktopAnimation;
    (property: DesktopProperty | LayerProperty, to: number, transition?: DesktopTransition | SpringName): DesktopAnimation;
};
type PresenceOwner = Omit<DesktopMotion, 'animate'> & {
    animate: ReturnType<typeof presetPlayback>;
};
export declare function presence(owner: PresenceOwner, options?: {
    enter?: Preset;
    exit?: Preset | LayoutExit;
    transition?: DesktopTransition;
    onRemove?: () => void;
}): {
    show: () => DesktopAnimation;
    hide: () => DesktopAnimation;
    dispose(): void;
};
export {};
//# sourceMappingURL=appkit-presence.d.ts.map