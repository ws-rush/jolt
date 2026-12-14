import { numericMap } from '../core/numeric-map.js';
import { scalarOperations } from '../core/scalar.js';
import { contextOf } from './context.js';
import { FrameScheduler } from './scheduler.js';
import { parseColor } from './style.js';
import { ArithmeticValueNode, ColorMappedNode, DerivedValueNode, NumericValue, } from './value.js';
/** The core's values, created with the first one. */
export function shareOf(core, host) {
    if (core.share)
        return core.share;
    const { document } = core;
    const view = document.defaultView;
    const scheduler = new FrameScheduler({
        now: () => view.performance.now(),
        request: (callback) => view.requestAnimationFrame(callback),
        cancel: (id) => view.cancelAnimationFrame(id),
        error: (error) => view.reportError(error),
    });
    const share = (core.share = {
        scheduler,
        nodes: new WeakMap(),
        values: new Set(),
        playbacks: new WeakSet(),
    });
    const visibility = () => scheduler.hidden(document.hidden);
    visibility();
    document.addEventListener('visibilitychange', visibility);
    const preference = core.runtime.onReducedMotion(() => {
        if (!host.engine)
            for (const value of [...share.values])
                value.preferenceChanged?.();
    });
    core.cleanups.add(() => {
        document.removeEventListener('visibilitychange', visibility);
        preference();
        for (const value of [...share.values])
            value.dispose();
        scheduler.dispose();
    });
    return share;
}
export const engineValues = (engine) => ({
    share: engine,
    document: engine.document,
    report: engine.report,
    assert: () => engine.assert(),
    reduced: () => engine.reduced(),
    timeScale: () => engine.settings.timeScale,
});
/** Values of a runtime or scope: on the core until a feature brings the engine in. */
export function valueHostOf(host) {
    if (host.engine)
        return engineValues(host.engine);
    const core = host.core;
    return {
        share: shareOf(core, host),
        document: core.document,
        report: (error) => core.document.defaultView.reportError(error),
        assert: core.assert,
        reduced: () => core.runtime.reducedMotion(),
        timeScale: () => core.settings.timeScale,
    };
}
/** Create through a runtime or scope; a scope adopts what it creates. */
export function valueFeature(motion, create, retain = false) {
    const { host, adopt } = contextOf(motion);
    const make = () => {
        const values = valueHostOf(host);
        values.assert();
        return create(values, host);
    };
    return adopt ? adopt(make, retain) : make();
}
/** Register a node and give its handle the scalar operations and mappings. */
export function valueHandle(host, node, handle) {
    const { nodes, values } = host.share;
    const operations = scalarOperations((op, operand, maximum) => {
        host.assert();
        const right = typeof operand === 'object' && operand !== null ? nodes.get(operand) : operand;
        if (operand !== undefined &&
            !(right instanceof NumericValue) &&
            (typeof operand !== 'number' || !Number.isFinite(operand)))
            throw new TypeError(process.env.NODE_ENV !== 'production' ? 'Scalar operands must belong to this runtime.' : joltErrorCode("J99FG1G"));
        const derived = new ArithmeticValueNode(node, op, right, maximum, host.report, () => values.delete(derived));
        return valueHandle(host, derived, derived.readableHandle());
    });
    const result = Object.assign(handle, operations, {
        to: ((input, output, options) => {
            host.assert();
            if (output.some((v) => typeof v === 'string')) {
                if (!output.every((v) => typeof v === 'string'))
                    throw new TypeError(process.env.NODE_ENV !== 'production' ? 'A color mapping requires color strings for every stop.' : joltErrorCode("JG4REYK"));
                const colors = output.map((value) => parseColor(host.document, value));
                const mapped = new ColorMappedNode(node, input, colors, options, host.report, () => values.delete(mapped));
                const result = mapped.colorHandle();
                values.add(mapped);
                nodes.set(result, mapped);
                return result;
            }
            const mapped = new DerivedValueNode(node, numericMap(input, output, options), host.report, () => values.delete(mapped));
            return valueHandle(host, mapped, mapped.readableHandle());
        }),
    });
    return register(host, node, result);
}
/** Register a node under a handle that only reads it. */
export function register(host, node, handle) {
    host.share.values.add(node);
    host.share.nodes.set(handle, node);
    return handle;
}
import { errorCode as joltErrorCode } from '../core/error-code.js'
//# sourceMappingURL=value-host.js.map