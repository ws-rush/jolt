import { defaults } from './core/properties.js';
export { precision } from './core/properties.js';
import { Color } from '@nativescript/core';
import { isDecorationProperty } from './core/decoration.js';
import { decorations } from './extensions.js';
import { isColorProperty, readColor } from './color.js';
const viewKeys = {
    opacity: 'opacity',
    x: 'translateX',
    y: 'translateY',
    scaleX: 'scaleX',
    scaleY: 'scaleY',
    rotate: 'rotate',
    rotateX: 'rotateX',
    rotateY: 'rotateY',
};
export function isProperty(key) {
    return Object.hasOwn(viewKeys, key) || isColorProperty(key) || isDecorationProperty(key);
}
export function readValue(view, property) {
    if (isColorProperty(property))
        return readColor(view, property);
    if (isDecorationProperty(property))
        return decorations(property).read(view, property);
    const value = view[viewKeys[property]];
    return typeof value === 'number' && !Number.isNaN(value) ? value : defaults[property];
}
export function writeValue(view, property, value) {
    if (isColorProperty(property)) {
        view[property] = new Color(value);
        return;
    }
    if (isDecorationProperty(property))
        return decorations(property).write(view, property, value);
    view[viewKeys[property]] = value;
}
//# sourceMappingURL=properties.js.map