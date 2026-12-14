const endpoints = new WeakMap();
const edges = new Set();
export function forgetGestureEndpoint(endpoint) {
    for (const edge of edges)
        if (edge.a === endpoint || edge.b === endpoint)
            edges.delete(edge);
}
export function registerGestureEndpoints(controller, resolve) {
    endpoints.set(controller, resolve);
    return () => {
        if (endpoints.get(controller) === resolve)
            endpoints.delete(controller);
    };
}
export function gestureEndpoint(controller, kind) {
    const endpoint = controller && endpoints.get(controller)?.(kind);
    if (!endpoint || endpoint.disposed)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'The Jolt recognizer must be mounted and enabled.' : joltErrorCode("JX2KFHT"));
    return endpoint;
}
/** Declare between mounted controllers. No relationships are changed during a contact. */
export function gestureRelations(relations) {
    if (!Array.isArray(relations) || !relations.length || relations.length > 128)
        throw new RangeError(process.env.NODE_ENV !== 'production' ? 'Declare 1..128 gesture relationships.' : joltErrorCode("JK6JZNR"));
    const pending = relations.map((item) => {
        if (!item || !['simultaneous', 'waitFor', 'block'].includes(item.relation))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Unknown gesture relationship.' : joltErrorCode("JQD5WTI"));
        const a = endpoints.get(item.gesture)?.(item.kind), b = endpoints.get(item.other)?.(item.otherKind);
        if (!a || !b || a.disposed || b.disposed || a === b)
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Relationships need distinct, mounted Jolt recognizers.' : joltErrorCode("JL9PL9U"));
        if (a.active || b.active)
            throw new Error(process.env.NODE_ENV !== 'production' ? 'Declare relationships before contact begins.' : joltErrorCode("J86XA6T"));
        return { a, b, kind: item.relation };
    });
    const all = [...edges]
        .filter((edge) => !edge.a.disposed && !edge.b.disposed)
        .concat(pending);
    const waiting = new Map();
    for (const edge of all) {
        if (edge.kind === 'simultaneous')
            continue;
        const [a, b] = edge.kind === 'waitFor' ? [edge.a, edge.b] : [edge.b, edge.a];
        if (!waiting.has(a))
            waiting.set(a, new Set());
        waiting.get(a).add(b);
        if (all.some((candidate) => candidate.kind === 'simultaneous' &&
            ((candidate.a === a && candidate.b === b) ||
                (candidate.a === b && candidate.b === a))))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A recognizer pair cannot be both simultaneous and ordered.' : joltErrorCode("J43AX0S"));
    }
    const done = new Set(), visiting = new Set();
    const visit = (node) => {
        if (visiting.has(node))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gesture failure requirements must not contain cycles.' : joltErrorCode("JM9SQEX"));
        if (done.has(node))
            return;
        visiting.add(node);
        for (const other of waiting.get(node) ?? [])
            visit(other);
        visiting.delete(node);
        done.add(node);
    };
    for (const node of waiting.keys())
        visit(node);
    const releases = [];
    let disposed = false;
    const dispose = () => {
        if (disposed)
            return;
        disposed = true;
        for (const release of releases.reverse())
            release();
        for (const edge of pending)
            edges.delete(edge);
    };
    try {
        for (const edge of pending) {
            releases.push(edge.a.connect(edge.b, edge.kind));
            edges.add(edge);
        }
    }
    catch (error) {
        dispose();
        throw error;
    }
    return {
        get disposed() {
            return disposed;
        },
        dispose,
    };
}
/** Browser arbitration. Native adapters execute the same directed failure policy in platform code. */
export class GestureArbiter {
    cancelInput;
    coordinate;
    disposed = false;
    phase = 'idle';
    contact;
    ready;
    links = new Set();
    releaseCoordination;
    constructor(cancelInput, coordinate) {
        this.cancelInput = cancelInput;
        this.coordinate = coordinate;
    }
    refreshCoordination() {
        if (this.links.size && !this.releaseCoordination)
            this.releaseCoordination = this.coordinate?.();
        else if (!this.links.size) {
            this.releaseCoordination?.();
            this.releaseCoordination = undefined;
        }
    }
    get active() {
        return this.phase === 'possible' || this.phase === 'active';
    }
    get coordinated() {
        return this.links.size > 0;
    }
    connect(other, kind) {
        if (!(other instanceof GestureArbiter))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Gesture runtimes must match.' : joltErrorCode("JKXG877"));
        const link = { a: this, b: other, kind };
        this.links.add(link);
        other.links.add(link);
        this.refreshCoordination();
        other.refreshCoordination();
        return () => {
            this.links.delete(link);
            other.links.delete(link);
            this.refreshCoordination();
            other.refreshCoordination();
            this.reject();
            other.reject();
        };
    }
    begin(contact) {
        if (this.disposed)
            return;
        this.contact = contact;
        this.phase = 'possible';
        this.ready = undefined;
    }
    request(ready) {
        if (this.disposed || this.phase === 'failed' || this.phase === 'recognized')
            return false;
        if (this.phase === 'active')
            return true;
        this.ready = ready;
        return this.resolve();
    }
    resolve() {
        if (!this.ready || this.phase !== 'possible')
            return false;
        for (const link of this.links) {
            if (link.kind === 'simultaneous')
                continue;
            const waits = link.kind === 'waitFor' ? link.a : link.b;
            const other = link.kind === 'waitFor' ? link.b : link.a;
            if (waits !== this || other.disposed || other.contact !== this.contact)
                continue;
            if (other.phase === 'active' || other.phase === 'recognized') {
                this.reject();
                return false;
            }
            if (other.phase === 'possible' && link.kind === 'waitFor')
                return false;
        }
        this.phase = 'active';
        const ready = this.ready;
        this.ready = undefined;
        for (const link of [...this.links]) {
            const loser = link.kind === 'block' && link.a === this
                ? link.b
                : link.kind === 'waitFor' && link.b === this
                    ? link.a
                    : undefined;
            if (loser && loser.contact === this.contact)
                loser.reject();
        }
        if (!this.disposed && this.phase === 'active')
            ready();
        return this.phase === 'active';
    }
    fail() {
        if (this.disposed || this.phase === 'failed' || this.phase === 'recognized')
            return;
        this.phase = 'failed';
        this.ready = undefined;
        for (const link of [...this.links])
            (link.a === this ? link.b : link.a).resolve();
    }
    finish() {
        if (this.phase === 'active') {
            this.phase = 'recognized';
            this.ready = undefined;
        }
        else
            this.fail();
    }
    reject() {
        if (!this.active)
            return;
        this.phase = 'failed';
        this.ready = undefined;
        this.cancelInput();
    }
    dispose() {
        if (this.disposed)
            return;
        this.reject();
        this.disposed = true;
        for (const link of [...this.links]) {
            const other = link.a === this ? link.b : link.a;
            other.reject();
            other.links.delete(link);
            other.refreshCoordination();
        }
        this.links.clear();
        this.ready = undefined;
        this.refreshCoordination();
        forgetGestureEndpoint(this);
    }
}
import { errorCode as joltErrorCode } from './error-code.js'
//# sourceMappingURL=gesture-relations.js.map