import { contextOf } from '../context.js';
import { pressOn } from '../features/press.js';
export function press(motion, ...args) {
    const { host, adopt } = contextOf(motion);
    const create = () => pressOn(host, ...args);
    return adopt ? adopt(create, false) : create();
}
//# sourceMappingURL=press.js.map