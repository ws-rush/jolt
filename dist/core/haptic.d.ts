export type HapticStyle = 'light' | 'medium' | 'heavy';
export interface HapticOptions {
    style: HapticStyle;
    /** Points from 0 to 1 over the finite animation, excluding its initial delay. Defaults to arrival. */
    times?: readonly number[];
}
export type Haptic = HapticStyle | HapticOptions | false;
/** Validate before any running animation is interrupted. */
export declare function resolveHaptic(haptic: Haptic | undefined): HapticOptions | undefined;
//# sourceMappingURL=haptic.d.ts.map