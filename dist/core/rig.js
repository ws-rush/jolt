export const rigChannels = ['x', 'y', 'scaleX', 'scaleY', 'rotate'];
const finite = (n) => typeof n === 'number' && Number.isFinite(n);
export const shortestRigAngle = (angle) => ((((angle + 180) % 360) + 360) % 360) - 180;
export function resolveRigDefinition(definition) {
    const parts = new Map(Object.entries(definition.parts).map(([name, part]) => [
        name,
        {
            ...part,
            pivot: part.pivot && { ...part.pivot },
            rest: { ...part.rest },
            rotation: part.rotation && [...part.rotation],
        },
    ]));
    if (!parts.size || parts.size > 64)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'A rig supports 1..64 parts.' : joltErrorCode("J2X7SJD"));
    const validateTransform = (values) => {
        for (const [key, value] of Object.entries(values))
            if (!rigChannels.includes(key) || !finite(value))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid rig transform.' : joltErrorCode("J87MX9W"));
    };
    const used = new Map();
    for (const [name, part] of parts) {
        validateTransform(part.rest);
        used.set(name, new Set(Object.keys(part.rest)));
        if (part.pivot && (!finite(part.pivot.x) || !finite(part.pivot.y)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid rig pivot.' : joltErrorCode("JH7JM38"));
        if (part.rotation &&
            (part.rotation.length !== 2 ||
                !part.rotation.every(finite) ||
                part.rotation[0] > part.rotation[1]))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid rotation limits.' : joltErrorCode("JL2M094"));
        const visited = new Set([name]);
        let parent = part.parent;
        while (parent !== undefined) {
            if (!parts.has(parent) || visited.has(parent))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Rig hierarchy contains a cycle or missing parent.' : joltErrorCode("JG5JPJH"));
            visited.add(parent);
            parent = parts.get(parent).parent;
        }
    }
    const poses = new Map(Object.entries(definition.poses).map(([name, pose]) => [
        name,
        Object.fromEntries(Object.entries(pose).map(([part, values]) => {
            if (!parts.has(part))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? `Unknown rig part "${part}".` : joltErrorCode("J023R14"));
            validateTransform(values);
            Object.keys(values).forEach((key) => used.get(part).add(key));
            return [part, { ...values }];
        })),
    ]));
    const sockets = new Map(Object.entries(definition.sockets ?? {}).map(([name, socket]) => {
        if (!parts.has(socket.part) ||
            !finite(socket.x) ||
            !finite(socket.y) ||
            (socket.units !== undefined && !['dip', 'relative'].includes(socket.units)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Invalid rig socket.' : joltErrorCode("J1EG7FR"));
        return [name, { ...socket }];
    }));
    const select = (layers) => {
        return layers.map((layer) => {
            if (!finite(layer.weight) || layer.weight < 0 || !poses.has(layer.pose))
                throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown pose or invalid blend weight.' : joltErrorCode("JP0P8S5"));
            return { pose: poses.get(layer.pose), weight: layer.weight };
        });
    };
    return { parts, poses, sockets, used, select };
}
export function rigDestination(part, name, property, rest, current, selected) {
    let total = 0, offset = 0;
    for (const layer of selected) {
        const value = layer.pose[name]?.[property];
        if (value === undefined)
            continue;
        total += layer.weight;
        offset +=
            (property === 'rotate' && !part.rotation
                ? shortestRigAngle(value - rest)
                : value - rest) * layer.weight;
    }
    const destination = rest + offset / Math.max(1, total);
    return property === 'rotate' && !part.rotation
        ? current + shortestRigAngle(destination - current)
        : destination;
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=rig.js.map