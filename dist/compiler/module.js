import { compileAngularMotion } from './angular.js';
import { compileCallSites } from './calls.js';
import { compileReactMotion, compileSolidMotion, } from './frameworks.js';
import { compileSvelteMotion } from './svelte.js';
import { compileVueMotion } from './vue.js';
const script = /\.(?:[cm]?[jt]sx?)$/;
/**
 * Everything the build plugins compile in one module: `v-motion` in Vue components, the
 * React, Svelte, Solid and Angular bindings, and static `animate()` calls.
 */
export async function compileModule(code, file, options = {}) {
    const results = [];
    let current = code;
    const run = (result) => {
        if (!result)
            return;
        results.push(result);
        current = result.code;
    };
    if (options.templates !== false) {
        if (file.endsWith('.vue'))
            run(await compileVueMotion(current, file, options));
        else if (file.endsWith('.svelte'))
            run(await compileSvelteMotion(current, file, options));
        else if (script.test(file))
            for (const compile of [
                compileReactMotion,
                compileSolidMotion,
                compileAngularMotion,
            ])
                run(compile(current, file, options));
    }
    if (script.test(file) && options.callSites !== false) {
        const result = compileCallSites(current, file, options);
        if (result)
            run({ ...result, css: '' });
    }
    if (!results.length)
        return undefined;
    return {
        code: current,
        css: results
            .map((result) => result.css)
            .filter(Boolean)
            .join('\n'),
        compiled: results.reduce((sum, result) => sum + result.compiled, 0),
        warnings: results.flatMap((result) => result.warnings),
    };
}
//# sourceMappingURL=module.js.map