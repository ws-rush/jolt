import { type View } from '@nativescript/core';
import type { EffectSource } from '../effect-handle.js';
import type { ParticleSettings } from '../particles.js';
/** Internal diagnostic seam for native conformance, not a public animation API. */
export declare function currentAndroidParticles(view: View, overlay?: boolean): org.rafaelaugusto.jolt.ParticleEmitter | undefined;
export declare function androidParticles(view: View, settings: ParticleSettings, overlay: boolean, owners: WeakMap<View, () => void>): EffectSource;
//# sourceMappingURL=android-particles.d.ts.map