import { isAndroid } from '@nativescript/core';
import { createAndroidDriver } from './android.js';
import { createIOSDriver } from './ios.js';
export function after(ms, callback) {
    const timer = setTimeout(callback, ms);
    return () => clearTimeout(timer);
}
let driver;
export function getDriver() {
    // NativeScript bundlers define __ANDROID__, which leaves the other platform's driver out.
    return (driver ??= (typeof __ANDROID__ === 'boolean' ? __ANDROID__ : isAndroid)
        ? createAndroidDriver()
        : createIOSDriver());
}
export function setDriver(next) {
    driver = next;
}
//# sourceMappingURL=index.js.map