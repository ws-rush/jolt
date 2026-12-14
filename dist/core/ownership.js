/** A registry per runtime/context. Tokens prevent old cleanup from changing a newer owner. */
export function createOwnership() {
    const revisions = new WeakMap();
    return {
        get(target, property) {
            return revisions.get(target)?.get(property);
        },
        claim(target, property) {
            let tokens = revisions.get(target);
            if (!tokens)
                revisions.set(target, (tokens = new Map()));
            const token = Symbol(property);
            tokens.set(property, token);
            return token;
        },
        invalidate(target, properties) {
            const tokens = revisions.get(target);
            for (const property of properties ?? tokens?.keys() ?? [])
                tokens?.set(property, Symbol(property));
        },
    };
}
//# sourceMappingURL=ownership.js.map