import { createPreset } from '../core/preset-recipe.js';
const identifierStart = /[A-Za-z_$]/;
const identifierPart = /[\w$]/;
class Reader {
    text;
    index = 0;
    constructor(text) {
        this.text = text;
    }
    space() {
        const { text } = this;
        for (;;) {
            while (this.index < text.length && /\s/.test(text[this.index]))
                this.index++;
            if (text.startsWith('//', this.index)) {
                const end = text.indexOf('\n', this.index);
                this.index = end < 0 ? text.length : end;
            }
            else if (text.startsWith('/*', this.index)) {
                const end = text.indexOf('*/', this.index + 2);
                if (end < 0)
                    throw new SyntaxError('Unclosed comment.');
                this.index = end + 2;
            }
            else
                return;
        }
    }
    peek() {
        this.space();
        return this.text[this.index];
    }
    eat(token) {
        this.space();
        if (!this.text.startsWith(token, this.index))
            return false;
        this.index += token.length;
        return true;
    }
    expect(token) {
        if (!this.eat(token))
            throw new SyntaxError(`Expected "${token}".`);
    }
    identifier() {
        this.space();
        const { text } = this;
        if (!identifierStart.test(text[this.index] ?? ''))
            return undefined;
        const start = this.index;
        while (identifierPart.test(text[this.index] ?? ''))
            this.index++;
        return text.slice(start, this.index);
    }
    string() {
        this.space();
        const quote = this.text[this.index];
        let value = '';
        this.index++;
        for (;;) {
            const char = this.text[this.index++];
            if (char === undefined)
                throw new SyntaxError('Unclosed string.');
            if (char === quote)
                return value;
            if (quote === '`' && char === '$' && this.text[this.index] === '{')
                throw new SyntaxError('Template expressions are not static.');
            if (char !== '\\') {
                value += char;
                continue;
            }
            const escaped = this.text[this.index++];
            const simple = {
                n: '\n',
                t: '\t',
                r: '\r',
                b: '\b',
                f: '\f',
                v: '\v',
                0: '\0',
            };
            if (escaped === undefined)
                throw new SyntaxError('Unclosed string.');
            if (escaped === 'u' || escaped === 'x') {
                const braced = escaped === 'u' && this.text[this.index] === '{';
                const end = braced
                    ? this.text.indexOf('}', this.index)
                    : this.index + (escaped === 'u' ? 4 : 2);
                const code = this.text.slice(this.index + (braced ? 1 : 0), end);
                if (!/^[\da-f]+$/i.test(code))
                    throw new SyntaxError('Invalid escape.');
                value += String.fromCodePoint(parseInt(code, 16));
                this.index = braced ? end + 1 : end;
            }
            else if (escaped === '\n')
                continue;
            else
                value += simple[escaped] ?? escaped;
        }
    }
    number() {
        this.space();
        const match = /^(?:0[xX][\da-fA-F_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d+)?)/.exec(this.text.slice(this.index));
        if (!match)
            return undefined;
        this.index += match[0].length;
        return Number(match[0].replaceAll('_', ''));
    }
    value() {
        const char = this.peek();
        let value;
        if (char === '"' || char === "'" || char === '`')
            value = this.string();
        else if (char === '[') {
            this.index++;
            const list = [];
            while (!this.eat(']')) {
                const item = this.value();
                list.push(item === undefined ? null : item);
                if (!this.eat(',')) {
                    this.expect(']');
                    break;
                }
            }
            value = list;
        }
        else if (char === '{') {
            this.index++;
            const object = {};
            while (!this.eat('}')) {
                const quote = this.peek();
                const key = quote === '"' || quote === "'"
                    ? this.string()
                    : (this.identifier() ?? this.number());
                if (key === undefined)
                    throw new SyntaxError('Expected a property name.');
                this.expect(':');
                const item = this.value();
                if (item !== undefined)
                    object[String(key)] = item;
                if (!this.eat(',')) {
                    this.expect('}');
                    break;
                }
            }
            value = object;
        }
        else if (char === '-' || char === '+') {
            this.index++;
            const next = this.value();
            if (typeof next !== 'number')
                throw new SyntaxError('Expected a number.');
            value = char === '-' ? -next : next;
        }
        else if (char !== undefined && /[\d.]/.test(char))
            value = this.number();
        else {
            const name = this.identifier();
            if (name === 'true')
                value = true;
            else if (name === 'false')
                value = false;
            else if (name === 'null')
                value = null;
            else if (name === 'Infinity')
                value = Infinity;
            else if (name === 'undefined')
                value = undefined;
            else
                throw new SyntaxError(`"${name ?? char}" is not static.`);
        }
        if (this.eat('as')) {
            if (this.identifier() !== 'const')
                throw new SyntaxError('Only "as const" is static.');
        }
        return value;
    }
}
/** The value of a JavaScript expression made only of literals, or undefined when it has code. */
export function parseLiteral(source) {
    const reader = new Reader(source);
    try {
        const value = reader.value();
        reader.space();
        if (reader.index !== source.length)
            return undefined;
        return { value };
    }
    catch {
        return undefined;
    }
}
const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
/** Animation and options as `animate()` takes them, when both are literals. */
export function staticCall(animation, options) {
    if (typeof animation !== 'string' && !isRecord(animation))
        return undefined;
    if (options !== undefined && typeof options !== 'string' && !isRecord(options))
        return undefined;
    return options === undefined ? { animation } : { animation, options };
}
const regexAfter = /(?:^|[^\w$])(?:return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else|yield|await)$/;
/**
 * Calls to `name(...)` and `object.name(...)` in JavaScript or TypeScript, outside of
 * strings, comments and regular expressions. Arguments are split at top-level commas.
 */
export function findCalls(source, names) {
    const calls = [];
    const stack = [];
    let i = 0;
    let previous = '';
    const skipString = (quote) => {
        i++;
        while (i < source.length && source[i] !== quote) {
            if (source[i] === '\\')
                i++;
            else if (source[i] === '\n' && quote !== '`')
                break;
            i++;
        }
        i++;
    };
    const templateDepth = [];
    let depth = 0;
    const skipTemplate = () => {
        i++;
        while (i < source.length) {
            if (source[i] === '\\')
                i += 2;
            else if (source[i] === '`') {
                i++;
                return;
            }
            else if (source[i] === '$' && source[i + 1] === '{') {
                i += 2;
                templateDepth.push(depth);
                depth++;
                return;
            }
            else
                i++;
        }
    };
    while (i < source.length) {
        const char = source[i];
        if (char === '/' && source[i + 1] === '/') {
            const end = source.indexOf('\n', i);
            i = end < 0 ? source.length : end;
            continue;
        }
        if (char === '/' && source[i + 1] === '*') {
            const end = source.indexOf('*/', i + 2);
            i = end < 0 ? source.length : end + 2;
            continue;
        }
        if (/\s/.test(char)) {
            i++;
            continue;
        }
        if (char === '"' || char === "'") {
            skipString(char);
            previous = 'string';
            continue;
        }
        if (char === '`') {
            skipTemplate();
            previous = 'string';
            continue;
        }
        if (char === '}' && templateDepth.at(-1) === depth - 1) {
            templateDepth.pop();
            depth--;
            i--;
            skipTemplate();
            previous = 'string';
            continue;
        }
        if (char === '/' &&
            (previous === '' ||
                /[(,=:[!&|?{};+\-*%<>~^]$/.test(previous) ||
                regexAfter.test(previous))) {
            i++;
            let inClass = false;
            while (i < source.length && source[i] !== '\n') {
                if (source[i] === '\\')
                    i++;
                else if (source[i] === '[')
                    inClass = true;
                else if (source[i] === ']')
                    inClass = false;
                else if (source[i] === '/' && !inClass)
                    break;
                i++;
            }
            i++;
            while (identifierPart.test(source[i] ?? ''))
                i++;
            previous = 'regex';
            continue;
        }
        if (identifierStart.test(char)) {
            const start = i;
            while (identifierPart.test(source[i] ?? ''))
                i++;
            const name = source.slice(start, i);
            let j = i;
            while (/\s/.test(source[j] ?? ''))
                j++;
            const before = source.slice(0, start).trimEnd();
            const member = before.endsWith('.') && !before.endsWith('..');
            if (source[j] === '(' && names.has(name) && !(member && before.endsWith('?.'))) {
                let object;
                let calleeStart = start;
                if (member) {
                    const match = /([A-Za-z_$][\w$]*)\s*\.$/.exec(before);
                    calleeStart = match ? before.length - match[0].length : before.length - 1;
                    object =
                        match && !before.slice(0, calleeStart).trimEnd().endsWith('.') ? match[1] : '';
                }
                else if (/(?:^|[^\w$])(?:function|class)$/.test(before))
                    calleeStart = -1;
                if (calleeStart >= 0) {
                    const call = {
                        start: calleeStart,
                        end: -1,
                        callee: { start: calleeStart, end: i, object, name },
                        args: [],
                    };
                    i = j + 1;
                    depth++;
                    stack.push({ call, argStart: i, close: ')' });
                    previous = '(';
                    continue;
                }
            }
            previous = name;
            continue;
        }
        if (char === '(' || char === '[' || char === '{') {
            depth++;
            stack.push({
                argStart: i + 1,
                close: char === '(' ? ')' : char === '[' ? ']' : '}',
            });
            previous = char;
            i++;
            continue;
        }
        if (char === ')' || char === ']' || char === '}') {
            const frame = stack.pop();
            depth--;
            if (frame?.call) {
                const text = source.slice(frame.argStart, i);
                if (text.trim())
                    frame.call.args.push({ start: frame.argStart, end: i, text });
                frame.call.end = i + 1;
                calls.push(frame.call);
            }
            previous = char;
            i++;
            continue;
        }
        if (char === ',') {
            const frame = stack.at(-1);
            if (frame?.call) {
                frame.call.args.push({
                    start: frame.argStart,
                    end: i,
                    text: source.slice(frame.argStart, i),
                });
                frame.argStart = i + 1;
            }
            previous = char;
            i++;
            continue;
        }
        previous = char;
        i++;
    }
    return calls.sort((a, b) => a.start - b.start);
}
/** The literal value of a call argument, when it has one. */
export function literalArgument(arg) {
    if (!arg)
        return { value: undefined };
    return parseLiteral(arg.text.trim());
}
/** The top-level elements of an array literal's source, or undefined for anything else. */
export function elementsOf(text) {
    const trimmed = text.trim();
    if (!trimmed.startsWith('[') || !trimmed.endsWith(']'))
        return undefined;
    const wrapped = `__jolt(${trimmed.slice(1, -1)})`;
    const call = findCalls(wrapped, new Set(['__jolt'])).find((found) => !found.start);
    if (!call || call.end !== wrapped.length)
        return undefined;
    const args = call.args.map((arg) => arg.text.trim());
    if (args.at(-1) === '')
        args.pop();
    return args.some((arg) => !arg) ? undefined : args;
}
const animateNames = new Set(['animate']);
const sequenceNames = new Set(['sequence', 'timeline']);
const presetNames = new Set(['definePreset']);
const recipeNames = new Set(['createPreset']);
/**
 * `animate()` calls whose animation and options are literals, and the steps of
 * `sequence([...])` and `timeline([...])` that are, without their `at`.
 */
export function scriptStaticCalls(source) {
    const calls = [];
    for (const call of findCalls(source, animateNames)) {
        if (call.args.length < 2 || call.args.length > 3)
            continue;
        const animation = literalArgument(call.args[1]);
        const options = literalArgument(call.args[2]);
        if (!animation || !options)
            continue;
        const found = staticCall(animation.value, options.value ?? undefined);
        if (found)
            calls.push(found);
    }
    for (const call of findCalls(source, sequenceNames)) {
        if (call.args.length !== 1)
            continue;
        for (const step of elementsOf(call.args[0].text) ?? []) {
            const args = elementsOf(step);
            if (!args || args.length < 2 || args.length > 3)
                continue;
            const animation = literalArgument({ text: args[1] });
            const options = literalArgument(args[2] === undefined ? undefined : { text: args[2] });
            if (!animation || !options)
                continue;
            let settings = options.value ?? undefined;
            if (isRecord(settings)) {
                const { at: _, ...rest } = settings;
                settings = rest;
            }
            const found = staticCall(animation.value, settings);
            if (found)
                calls.push(found);
        }
    }
    return calls;
}
/**
 * `definePreset(name, preset)` calls whose name is a string and whose preset is a literal
 * or `createPreset()` with literal arguments.
 */
export function scriptPresets(source) {
    const found = new Map();
    for (const call of findCalls(source, presetNames)) {
        if (call.args.length !== 2)
            continue;
        const name = literalArgument(call.args[0])?.value;
        if (typeof name !== 'string')
            continue;
        const text = call.args[1].text.trim();
        const literal = parseLiteral(text);
        if (literal && isRecord(literal.value)) {
            found.set(name, literal.value);
            continue;
        }
        const recipe = findCalls(text, recipeNames).find((inner) => !inner.start);
        if (!recipe || recipe.end !== text.length || recipe.callee.object !== undefined)
            continue;
        const args = recipe.args.map((arg) => literalArgument(arg));
        if (args.length < 1 || args.length > 2 || args.some((arg) => !arg))
            continue;
        try {
            found.set(name, createPreset(args[0].value, (args[1]?.value ?? undefined)));
        }
        catch { }
    }
    return found;
}
//# sourceMappingURL=scan.js.map