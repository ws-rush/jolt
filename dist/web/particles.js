import { sampleParticle } from '../core/particle-motion.js';
import { decorativeLayer, effectOptions, effectOwnership, effectTarget, positioned, } from './effect.js';
import { parseColor } from './style.js';
import { colorCSS } from './properties.js';
import { bounded, SurfaceLoop } from './surface-effect.js';
const keys = [
    'colors',
    'shape',
    'source',
    'rate',
    'lifetime',
    'size',
    'velocity',
    'velocityRange',
    'angle',
    'spread',
    'gravity',
    'spin',
    'spinRange',
    'fadeOut',
    'duration',
];
const palette = ['#facc15', '#ef4444', '#3b82f6', '#22c55e', '#a855f7'];
function settings(input, host, burst) {
    effectOptions(input, keys);
    const colors = input.colors ?? ['#ffffff'];
    if (!Array.isArray(colors) || !colors.length || colors.length > 32)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Particles need 1 to 32 CSS colors.' : joltErrorCode("JUCPQKK"));
    const parsed = Array.from(colors, (color) => {
        if (typeof color !== 'string')
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid particle color.' : joltErrorCode("JP0JZJX"));
        return colorCSS(parseColor(host.document, color));
    });
    const shape = input.shape ?? 'circle', source = input.source ?? 'center';
    if (!['circle', 'rectangle', 'ring'].includes(shape) ||
        !['center', 'top', 'bottom'].includes(source))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid particle shape or source.' : joltErrorCode("JMTJRA1"));
    const lifetime = bounded(input.lifetime ?? 3000, 'lifetime', 1, 60000);
    const rate = bounded(input.rate ?? 20, 'rate', 0, burst ? 50000 : 10000);
    if (!burst && (rate * lifetime) / 1000 > 10000)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'At most 10000 live particles.' : joltErrorCode("JLGWMTD"));
    const fadeOut = input.fadeOut ?? true;
    if (typeof fadeOut !== 'boolean')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'fadeOut must be boolean.' : joltErrorCode("JYKS5TF"));
    return {
        colors: parsed,
        shape,
        source,
        lifetime,
        rate,
        fadeOut,
        duration: input.duration === undefined
            ? undefined
            : bounded(input.duration, 'duration', 1, 2147483647 - lifetime - 50),
        size: bounded(input.size ?? 6, 'size', 1, 128),
        velocity: bounded(input.velocity ?? 60, 'velocity', 0, 10000),
        velocityRange: bounded(input.velocityRange ?? 0, 'velocityRange', 0, 10000),
        angle: bounded(input.angle ?? -90, 'angle', -360, 360),
        spread: bounded(input.spread ?? 30, 'spread', 0, 360),
        gravity: bounded(input.gravity ?? 0, 'gravity', -10000, 10000),
        spin: bounded(input.spin ?? 0, 'spin', -3600, 3600),
        spinRange: bounded(input.spinRange ?? 0, 'spinRange', 0, 3600),
    };
}
export function createParticles(target, input, host) {
    effectTarget(target, host);
    return start(target, settings(input, host, false), host, false);
}
export function createConfetti(target, input, host) {
    effectTarget(target, host);
    effectOptions(input, ['count', 'colors']);
    const count = bounded(input.count ?? 80, 'count', 0, 10000);
    if (!Number.isInteger(count))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Confetti count must be an integer.' : joltErrorCode("J76ZBSX"));
    return start(target, settings({
        colors: input.colors ?? palette,
        shape: 'rectangle',
        rate: count * 5,
        duration: 200,
        lifetime: 2200,
        size: 8,
        velocity: 260,
        velocityRange: 100,
        angle: -90,
        spread: 100,
        gravity: 420,
        spinRange: 360,
    }, host, true), host, true);
}
function start(target, options, host, burst) {
    const view = effectTarget(target, host);
    const layer = decorativeLayer(target, burst ? 'confetti' : 'particles');
    const canvas = host.document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%;';
    layer.append(canvas);
    const context = canvas.getContext('2d');
    let loop, ended = false, frames = 0;
    let population = [], next = 0;
    let resolve;
    const finished = new Promise((yes) => {
        resolve = yes;
    });
    const off = [];
    const cleanup = (completed = false) => {
        if (ended)
            return;
        ended = true;
        loop?.dispose();
        layer.remove();
        population = [];
        for (const release of off.splice(0).reverse())
            release();
        resolve(completed);
    };
    const handle = Object.defineProperties(Object.assign(() => cleanup(), {
        finished,
        stop: () => cleanup(),
        dispose: () => cleanup(),
        cancel: () => cleanup(),
        pause: () => loop?.pause(),
        play: () => loop?.play(),
        suspend: () => loop?.suspend(),
        resume: () => loop?.resume(),
        snapshot: () => ({
            backend: context ? 'canvas-2d' : 'none',
            particles: population.length,
            frames,
        }),
    }), {
        disposed: { get: () => ended },
        paused: { get: () => loop?.paused ?? false },
        suspended: { get: () => loop?.suspended ?? false },
    });
    try {
        off.push(effectOwnership(target, burst ? 'confetti' : 'particles', host, () => cleanup()));
        if (!context || !options.rate || (burst && host.reduced())) {
            cleanup();
            return handle;
        }
        const origin = target.getBoundingClientRect();
        if (burst) {
            layer.style.cssText += 'position:fixed;inset:0;border-radius:0;z-index:2147483647;';
            host.document.body.append(layer);
        }
        else {
            off.push(positioned(target));
            target.append(layer);
        }
        const timeScale = host.settings().timeScale;
        const paint = (elapsed, reduced) => {
            const time = elapsed * timeScale;
            const width = burst ? view.innerWidth : target.clientWidth;
            const height = burst ? view.innerHeight : target.clientHeight;
            const ratio = Math.min(view.devicePixelRatio || 1, 2, Math.sqrt(4194304 / Math.max(1, width * height)));
            const w = Math.max(1, Math.round(width * ratio)), h = Math.max(1, Math.round(height * ratio));
            if (canvas.width !== w)
                canvas.width = w;
            if (canvas.height !== h)
                canvas.height = h;
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
            context.clearRect(0, 0, width, height);
            if (reduced) {
                population = [];
                next = (time * options.rate) / 1000;
                if (burst)
                    cleanup();
                return;
            }
            if (options.duration !== undefined && time >= options.duration + options.lifetime) {
                cleanup(true);
                return;
            }
            population = population.filter((p) => time - p.born < options.lifetime);
            const last = Math.floor((Math.min(time, options.duration ?? Infinity) * options.rate) / 1000);
            next = Math.max(Math.ceil(next), Math.floor(((time - options.lifetime) * options.rate) / 1000), 0);
            // Skip expired births after a busy frame; never allocate an unbounded backlog.
            for (; next < last && population.length < 10000; next++) {
                const angle = ((options.angle + (Math.random() - 0.5) * options.spread) * Math.PI) / 180;
                const speed = Math.max(0, options.velocity + (Math.random() - 0.5) * options.velocityRange);
                population.push({
                    born: ((next + 1) * 1000) / options.rate,
                    x: burst
                        ? origin.left + origin.width / 2
                        : options.source === 'center'
                            ? width / 2
                            : Math.random() * width,
                    y: burst
                        ? origin.top + origin.height / 2
                        : options.source === 'center'
                            ? height / 2
                            : options.source === 'bottom'
                                ? height
                                : 0,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    spin: ((options.spin + (Math.random() - 0.5) * options.spinRange) * Math.PI) / 180,
                    color: options.colors[Math.floor(Math.random() * options.colors.length)],
                });
            }
            for (const p of population) {
                const sample = sampleParticle(p.x, p.y, p.vx, p.vy, options.gravity, p.spin, options.lifetime, time - p.born, options.fadeOut);
                context.save();
                context.translate(sample.x, sample.y);
                context.rotate(sample.rotation);
                context.globalAlpha = sample.opacity;
                context.fillStyle = context.strokeStyle = p.color;
                const size = options.size;
                if (options.shape === 'rectangle')
                    context.fillRect(-size / 2, -size / 4, size, size / 2);
                else {
                    context.beginPath();
                    context.arc(0, 0, size / 2, 0, Math.PI * 2);
                    if (options.shape === 'ring') {
                        context.lineWidth = Math.max(1, size / 8);
                        context.stroke();
                    }
                    else
                        context.fill();
                }
                context.restore();
            }
            frames++;
        };
        loop = new SurfaceLoop(target, host, paint, cleanup, () => layer.isConnected);
        loop.refresh();
        return handle;
    }
    catch (error) {
        cleanup();
        throw error;
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=particles.js.map