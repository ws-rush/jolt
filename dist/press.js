import { gestureEndpoint, registerGestureEndpoints } from './core/gesture-relations.js';
import { Application, Color, } from '@nativescript/core';
import { pressInput } from './press-input.js';
import { isColorProperty } from './color.js';
import { animate, startingValues, stop, toView } from './animate.js';
import { identity } from './mixes.js';
import { readValue } from './properties.js';
const pressIn = { type: 'spring', duration: 200, bounce: 0 };
const release = { type: 'spring', duration: 450, bounce: 0.35 };
/**
 * Animates the view to `pressed` while a finger is on it, and back once it's lifted.
 * Returns a function that removes the effect.
 *
 * ```ts
 * press(button)
 * press(card, { scale: 0.97, opacity: 0.85 })
 * ```
 */
export function press(target, pressed = { scale: 0.96 }, options) {
    const view = toView(target);
    const properties = [...startingValues(pressed, options).keys()];
    const layer = typeof options === 'object' ? options.layer : undefined;
    let rest;
    let active;
    const onTouch = (event) => {
        if (Application.suspended) {
            cancel();
            return;
        }
        const { action } = event;
        if (action === 'down' && !rest && view.isEnabled !== false) {
            rest = Object.fromEntries(properties.map((p) => [
                p,
                layer !== undefined
                    ? identity(p)
                    : isColorProperty(p)
                        ? new Color(readValue(view, p))
                        : readValue(view, p),
            ]));
            active = animate(view, pressed, options ?? pressIn);
        }
        else if ((action === 'up' || action === 'cancel') && rest) {
            active = animate(view, rest, typeof options === 'object'
                ? { ...options, relative: false }
                : (options ?? release));
            rest = undefined;
        }
    };
    const cancel = () => {
        active?.stop();
        // A completed press still holds its layer contribution until it is removed.
        if (layer !== undefined)
            stop(view, properties, { layer });
        active = undefined;
        rest = undefined;
    };
    const detach = pressInput(view, onTouch);
    view.on('unloaded', cancel);
    const dispose = () => {
        detach();
        view.off('unloaded', cancel);
        cancel();
    };
    registerGestureEndpoints(dispose, (kind) => gestureEndpoint(detach, kind));
    return dispose;
}
//# sourceMappingURL=press.js.map