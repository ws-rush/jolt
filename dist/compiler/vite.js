import { compileModule } from './module.js';
import { hash } from './web.js';
const prefix = 'virtual:jolt/';
const resolved = '/__jolt/';
const compiled = /\.(?:vue|svelte|[cm]?[jt]sx?)$/;
/**
 * Resolves static motion during a Vite build: `v-motion` in Vue components, the React,
 * Svelte, Solid and Angular bindings with literal values become CSS, and `animate()`
 * calls with static arguments play their embedded curves without the core.
 *
 * ```ts
 * import { jolt } from '@rafaelaugusto/jolt/vite'
 * export default defineConfig({ plugins: [jolt(), vue()] })
 * ```
 */
export function jolt(options = {}) {
    const styles = new Map();
    const cssImport = (css) => {
        const name = `${hash(css)}.css`;
        styles.set(name, css);
        return `import ${JSON.stringify(prefix + name)}`;
    };
    return {
        name: 'jolt:compile',
        enforce: 'pre',
        resolveId(id) {
            if (id.startsWith(prefix))
                return resolved + id.slice(prefix.length);
            if (id.startsWith(resolved) && styles.has(id.slice(resolved.length)))
                return id;
            return null;
        },
        load(id) {
            return id.startsWith(resolved)
                ? (styles.get(id.slice(resolved.length)) ?? null)
                : null;
        },
        async transform(code, id) {
            const [file = id, query] = id.split('?', 2);
            if (query !== undefined || file.includes('/node_modules/') || !compiled.test(file))
                return null;
            const result = await compileModule(code, file, { ...options, cssImport });
            if (!result)
                return null;
            for (const warning of result.warnings)
                this.warn(warning);
            return result.code === code ? null : { code: result.code, map: null };
        },
    };
}
//# sourceMappingURL=vite.js.map