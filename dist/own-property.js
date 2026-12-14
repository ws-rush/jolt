/** Puts back the own property a patch replaced, or removes it when the object had none. */
export function restoreOwnProperty(target, key, descriptor) {
    if (descriptor)
        Object.defineProperty(target, key, descriptor);
    else
        delete target[key];
}
//# sourceMappingURL=own-property.js.map