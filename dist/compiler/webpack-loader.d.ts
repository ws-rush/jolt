import type { JoltWebpackOptions } from './webpack.js';
interface LoaderContext {
    resourcePath: string;
    resourceQuery: string;
    async(): (error: Error | null, code?: string) => void;
    getOptions(): JoltWebpackOptions & {
        kind?: 'component' | 'script';
        tables?: string[];
        css?: string;
    };
    addDependency(file: string): void;
    addContextDependency(folder: string): void;
    emitWarning(warning: Error): void;
}
export default function joltLoader(this: LoaderContext, source: string): void;
export {};
//# sourceMappingURL=webpack-loader.d.ts.map