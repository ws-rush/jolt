/// <reference types="@nativescript/types-ios/lib/ios/objc-x86_64/objc!SceneKit" preserve="true" />
import { type ColorValue } from './color.js';
import { type NativeProperty } from './native-property.js';
/** SCNLight intensity, finite and nonnegative. Non-spatial: retains timing under reduced motion. */
export declare const sceneKitLightIntensity: (light: SCNLight) => NativeProperty<number>;
/** Solid UIColor/CGColor light color. Returns a normalized sRGB Color from get(). */
export declare const sceneKitLightColor: (light: SCNLight) => NativeProperty<ColorValue>;
/** SCNMaterial transparency in 0..1; does not change transparencyMode/transparent contents. */
export declare const sceneKitMaterialTransparency: (material: SCNMaterial) => NativeProperty<number>;
/** Solid color diffuse contents only; never converts a texture into a color. */
export declare const sceneKitMaterialDiffuse: (material: SCNMaterial) => NativeProperty<ColorValue>;
/** Solid color emission contents only; does not make the material illuminate nearby geometry. */
export declare const sceneKitMaterialEmission: (material: SCNMaterial) => NativeProperty<ColorValue>;
//# sourceMappingURL=scene-appearance.d.ts.map