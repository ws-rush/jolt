/// <reference types="@nativescript/types-ios/lib/ios/objc-x86_64/objc!SceneKit" preserve="true" />
import { type NativeProperty } from './native-property.js';
export type SceneUniformType = 'float' | 'float2' | 'float3' | 'float4';
export type SceneUniformValue<T extends SceneUniformType> = T extends 'float' ? number : T extends 'float2' ? readonly [number, number] : T extends 'float3' ? readonly [number, number, number] : readonly [number, number, number, number];
export interface SceneUniformOptions<T extends SceneUniformType> {
    type: T;
    /** Finite inclusive limits applied to every component; spring overshoot is clamped. */
    range: readonly [number, number];
    /** One application-defined unit per component. Vectors have no implicit color conversion. */
    units: readonly string[];
    /** Spatial uniforms jump under Reduced Motion; appearance uniforms keep their timing. */
    motion: 'spatial' | 'appearance';
}
/** Scene environment multiplier, nonnegative; leaves the environment/background images untouched. */
export declare const sceneKitEnvironmentIntensity: (scene: SCNScene) => NativeProperty<number>;
/** Declared Metal shaderModifiers input, initialized by the application before attachment. */
export declare function sceneKitUniform<T extends SceneUniformType>(target: SCNMaterial | SCNGeometry, name: string, options: SceneUniformOptions<T>): NativeProperty<SceneUniformValue<T>>;
//# sourceMappingURL=scene-shader.d.ts.map