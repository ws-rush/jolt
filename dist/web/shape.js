import { shapePath, compatible, pathString } from '../core/shape-path.js';
import { createTrack } from '../core/track.js';
import { resolveTransition } from '../core/transition.js';
import { decorativeLayer, EffectAnimation, effectOptions, effectOwnership, effectTarget, positioned, } from './effect.js';
import { valuePlan } from './value-playback.js';
import { parseColor } from './style.js';
import { colorCSS } from './properties.js';
import { bounded } from './surface-effect.js';
function resolve(base, values) {
    effectOptions(values, ['d', 'strokeStart', 'strokeEnd']);
    const path = values.d === undefined ? base.path : shapePath(values.d);
    const start = bounded(values.strokeStart ?? base.start, 'strokeStart', 0, 1), end = bounded(values.strokeEnd ?? base.end, 'strokeEnd', 0, 1);
    if (path.contours > 1 && (start !== 0 || end !== 1))
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Partial stroke drawing requires one continuous subpath.' : joltErrorCode("J8DR51W"));
    return { path, start, end };
}
export function createShape(target, options, host) {
    effectTarget(target, host);
    effectOptions(options, [
        'd',
        'unload',
        'viewBox',
        'stroke',
        'fill',
        'strokeWidth',
        'lineCap',
        'lineJoin',
        'fillRule',
        'strokeStart',
        'strokeEnd',
    ]);
    if (options.unload !== undefined &&
        options.unload !== 'stop' &&
        options.unload !== 'pause')
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid shape unload policy.' : joltErrorCode("JANQSKW"));
    let frame = resolve({ path: shapePath(options.d), start: 0, end: 1 }, { strokeStart: options.strokeStart, strokeEnd: options.strokeEnd });
    if (!Array.isArray(options.viewBox) || options.viewBox.length !== 4)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'viewBox needs four numbers.' : joltErrorCode("JTCMHHS"));
    const box = Array.from(options.viewBox, (n, i) => bounded(n, 'viewBox', i < 2 ? -1000000 : 0.001, 1000000));
    const stroke = colorCSS(parseColor(host.document, options.stroke ?? '#202630')), fill = colorCSS(parseColor(host.document, options.fill ?? 'transparent'));
    const width = bounded(options.strokeWidth ?? 2, 'strokeWidth', 0, 1000);
    const cap = options.lineCap ?? 'round', join = options.lineJoin ?? 'round', rule = options.fillRule ?? 'nonzero';
    if (!['butt', 'round', 'square'].includes(cap) ||
        !['miter', 'round', 'bevel'].includes(join) ||
        !['nonzero', 'evenodd'].includes(rule))
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid shape cap, join or fill rule.' : joltErrorCode("JY5641J"));
    const layer = decorativeLayer(target, 'shape');
    const svg = host.document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', box.join(' '));
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.style.display = 'block';
    const filled = host.document.createElementNS(svg.namespaceURI, 'path');
    filled.setAttribute('fill', fill);
    filled.setAttribute('fill-rule', rule);
    const line = host.document.createElementNS(svg.namespaceURI, 'path');
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke', stroke);
    line.setAttribute('stroke-width', String(width));
    line.setAttribute('stroke-linecap', cap);
    line.setAttribute('stroke-linejoin', join);
    svg.append(filled, line);
    layer.append(svg);
    let ended = false, held = false, detached = false, restart = false;
    let active;
    const off = [];
    const paint = () => {
        if (ended)
            return;
        const d = pathString(frame.path);
        filled.setAttribute('d', d);
        line.setAttribute('d', d);
        const length = line.getTotalLength();
        const visible = Math.max(0, frame.end - frame.start) * length;
        line.setAttribute('stroke-dasharray', frame.start === 0 && frame.end === 1 ? 'none' : `${visible} ${length + 1}`);
        line.setAttribute('stroke-dashoffset', String(-frame.start * length));
        line.style.visibility = visible === 0 ? 'hidden' : 'visible';
    };
    const stop = () => {
        active?.stop();
        active = undefined;
    };
    const dispose = () => {
        if (ended)
            return;
        stop();
        ended = true;
        layer.remove();
        for (const release of off.splice(0).reverse())
            release();
    };
    const intact = () => target.ownerDocument === host.document &&
        layer.parentNode === target &&
        svg.parentNode === layer;
    const valid = () => target.isConnected && intact();
    const hold = () => {
        if (active && !active.paused) {
            restart = true;
            active.pause();
        }
    };
    const continuePlayback = () => {
        if (held || detached || ended)
            return;
        if (restart)
            active?.play();
        restart = false;
    };
    const retainDetached = () => {
        if (ended || options.unload !== 'pause' || target.isConnected || !intact())
            return false;
        detached = true;
        hold();
        return true;
    };
    const assert = () => {
        if (ended || !valid()) {
            if (!retainDetached())
                dispose();
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Shape is disposed or detached.' : joltErrorCode("J2KVUOU"));
        }
    };
    const handle = {
        get disposed() {
            return ended;
        },
        get suspended() {
            return held;
        },
        animate(values, transition = {}) {
            assert();
            const to = resolve(frame, values);
            compatible(frame.path, to.path);
            const config = valuePlan(transition);
            if (config.layer !== undefined)
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Shapes own their geometry channels.' : joltErrorCode("JFCNW0F"));
            const track = createTrack('x', [0, 1], resolveTransition(config, 'x', 2), 0, host.settings());
            if (!Number.isFinite(track.end))
                throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Shape playback must be finite.' : joltErrorCode("JHDAN5Q"));
            stop();
            const from = frame;
            const render = (time) => {
                const t = track.valueAt(time);
                frame = {
                    path: {
                        ...from.path,
                        points: from.path.points.map((p, i) => p + (to.path.points[i] - p) * t),
                    },
                    start: Math.max(0, Math.min(1, from.start + (to.start - from.start) * t)),
                    end: Math.max(0, Math.min(1, from.end + (to.end - from.end) * t)),
                };
                paint();
            };
            active = new EffectAnimation(host, track.end, [], render, (completed, time) => {
                render(completed ? track.end : time);
                active = undefined;
            });
            if (held || detached) {
                active.pause();
                restart = true;
            }
            return active;
        },
        set(values) {
            assert();
            const to = resolve(frame, values);
            stop();
            frame = to;
            paint();
        },
        snapshot: () => ({
            d: pathString(frame.path),
            strokeStart: frame.start,
            strokeEnd: frame.end,
            attached: !ended && valid(),
        }),
        stop,
        suspend() {
            if (held || ended)
                return;
            held = true;
            hold();
        },
        resume() {
            if (!held || ended)
                return;
            held = false;
            if (valid())
                detached = false;
            continuePlayback();
        },
        dispose,
    };
    try {
        off.push(effectOwnership(target, 'shape', host, dispose), positioned(target));
        target.append(layer);
        paint();
        off.push(host.register(target, {
            get disposed() {
                return ended;
            },
            get paused() {
                return held;
            },
            pause: handle.suspend,
            play: handle.resume,
            cancel: stop,
            dispose,
            retainDetached,
        }, () => {
            if (!valid()) {
                if (!retainDetached())
                    dispose();
            }
            else if (detached) {
                detached = false;
                continuePlayback();
            }
        }));
        return handle;
    }
    catch (error) {
        dispose();
        throw error;
    }
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=shape.js.map