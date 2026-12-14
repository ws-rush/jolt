export function cloneFrame(frame) {
    return { ...frame, colors: [...frame.colors], stops: [...frame.stops] };
}
export function put(frame, key, value) {
    if (key.startsWith('color:'))
        frame.colors[Number(key.slice(6))] = value;
    else if (key.startsWith('stop:'))
        frame.stops[Number(key.slice(5))] = value;
    else
        frame[key] = value;
}
export function take(frame, key) {
    if (key.startsWith('color:'))
        return frame.colors[Number(key.slice(6))];
    if (key.startsWith('stop:'))
        return frame.stops[Number(key.slice(5))];
    return frame[key];
}
/** Project overshooting stops without reordering color identities. */
export function projectGradient(frame) {
    frame.radius = Math.max(0, frame.radius);
    frame.stops = frame.stops.map((stop) => Math.min(1, Math.max(0, stop)));
    for (let i = 1; i < frame.stops.length; i++)
        frame.stops[i] = Math.max(frame.stops[i - 1], frame.stops[i]);
    return frame;
}
//# sourceMappingURL=gradient.js.map