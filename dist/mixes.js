import { extensions, needsEngine } from './extensions.js';
/** The channel of regular animations; layers are named next to it. */
export const BASE = '';
export const multiplies = (property) => property === 'opacity' || property === 'scaleX' || property === 'scaleY';
export const identity = (property) => (multiplies(property) ? 1 : 0);
export const layerable = (property) => multiplies(property) ||
    property === 'x' ||
    property === 'y' ||
    property === 'rotate' ||
    property === 'rotateX' ||
    property === 'rotateY';
/** What the engine holds instead of a driver handle while a property is mixed. */
export class MixHandle {
    mix;
    key;
    constructor(mix, key) {
        this.mix = mix;
        this.key = key;
    }
    elapsed() {
        return this.mix.elapsed(this.key);
    }
    control(position, paused) {
        this.mix.control(this.key, position, paused);
    }
}
const mixes = new WeakMap();
export function mixOf(view, property) {
    return mixes.get(view)?.get(property);
}
export function mixesOf(view) {
    return [...(mixes.get(view)?.values() ?? [])];
}
export function mixAt(view, property, create = extensions.mix ?? needsEngine('A layer')) {
    let properties = mixes.get(view);
    if (!properties)
        mixes.set(view, (properties = new Map()));
    let mix = properties.get(property);
    if (!mix)
        properties.set(property, (mix = create(view, property)));
    return mix;
}
export function forgetMix(mix) {
    const properties = mixes.get(mix.view);
    if (properties?.get(mix.property) === mix)
        properties.delete(mix.property);
}
//# sourceMappingURL=mixes.js.map