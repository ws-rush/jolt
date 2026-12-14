import { type EffectHost } from './effect.js';
export interface WebParticleOptions {
    colors?: readonly string[];
    shape?: 'circle' | 'rectangle' | 'ring';
    source?: 'center' | 'top' | 'bottom';
    rate?: number;
    lifetime?: number;
    size?: number;
    velocity?: number;
    velocityRange?: number;
    angle?: number;
    spread?: number;
    gravity?: number;
    spin?: number;
    spinRange?: number;
    fadeOut?: boolean;
    duration?: number;
}
export interface WebConfettiOptions {
    count?: number;
    colors?: readonly string[];
}
export interface WebParticles {
    (): void;
    readonly disposed: boolean;
    readonly paused: boolean;
    readonly suspended: boolean;
    readonly finished: Promise<boolean>;
    pause(): void;
    play(): void;
    suspend(): void;
    resume(): void;
    stop(): void;
    cancel(): void;
    dispose(): void;
    snapshot(): {
        backend: 'canvas-2d' | 'none';
        particles: number;
        frames: number;
    };
}
export declare function createParticles(target: HTMLElement, input: WebParticleOptions, host: EffectHost): WebParticles;
export declare function createConfetti(target: HTMLElement, input: WebConfettiOptions, host: EffectHost): WebParticles;
//# sourceMappingURL=particles.d.ts.map