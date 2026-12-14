import { ListView, View } from '@nativescript/core';
import { animate, endingValues, startingValues, toView } from './animate.js';
import { getDriver } from './driver/index.js';
import { stopView } from './engine.js';
import { writeValue } from './properties.js';
/**
 * Plays an animation on each row of a list as it comes on screen. Rows are
 * recycled, so a row that is reused for another item starts over, or settles
 * at the end values when that item was already shown and `once` is set.
 * Returns a function that removes the effect.
 *
 * ```ts
 * animateItems(listView, 'fadeInUp')
 * animateItems(listView, 'fadeInUp', { once: true })
 * ```
 */
export function animateItems(list, animation, options) {
    const source = toView(list);
    const { once = false, ...rest } = typeof options === 'object' ? options : {};
    if (rest.stagger !== undefined)
        throw new TypeError(process.env.NODE_ENV !== 'production' ? 'animateItems animates one row at a time; stagger has no effect.' : joltErrorCode("JET3A7J"));
    const transition = typeof options === 'string' ? options : rest;
    const properties = [...startingValues(animation, transition).keys()];
    const ends = endingValues(animation, transition);
    const rows = new Set();
    const owners = new WeakMap();
    const seenItems = new WeakSet();
    const seenKeys = new Set();
    const pending = [];
    let queued = false;
    let disposed = false;
    const settle = (row) => {
        owners.get(row)?.stop();
        owners.delete(row);
        stopView(row, properties);
        for (const [property, value] of ends)
            if (value !== null)
                writeValue(row, property, value);
        getDriver().sync?.(row);
    };
    const releaseRow = (row) => {
        if (!rows.delete(row))
            return;
        row.off('unloaded', onRowUnloaded);
        settle(row);
    };
    const onRowUnloaded = (event) => releaseRow(event.object);
    const show = (row, { item, key }) => {
        if (!rows.has(row)) {
            rows.add(row);
            row.on('unloaded', onRowUnloaded);
        }
        const tracked = typeof item === 'object' && item !== null;
        const seen = tracked ? seenItems.has(item) : seenKeys.has(key);
        if (tracked)
            seenItems.add(item);
        else
            seenKeys.add(key);
        if (once && seen)
            settle(row);
        else {
            owners.get(row)?.stop();
            stopView(row, properties);
            owners.set(row, animate(row, animation, transition));
        }
    };
    const flush = () => {
        queued = false;
        if (disposed)
            return;
        const current = new Set();
        const fresh = [];
        source.eachChildView((child) => {
            current.add(child);
            if (!rows.has(child))
                fresh.push(child);
            return true;
        });
        for (const row of rows)
            if (!current.has(row))
                releaseRow(row);
        for (const entry of pending.splice(0)) {
            const row = fresh.find((candidate) => candidate._listViewItemIndex === entry.index &&
                candidate._listViewSectionIndex === entry.section) ??
                fresh.find((candidate) => entry.item !== undefined && candidate.bindingContext === entry.item);
            if (!row)
                continue;
            fresh.splice(fresh.indexOf(row), 1);
            show(row, entry);
        }
    };
    const onItemLoading = (event) => {
        const { index, section, view } = event;
        const item = section === undefined
            ? source._getDataItem?.(index)
            : source._getDataItemInSection?.(section, index);
        const entry = { index, section, item, key: `${section ?? ''}:${index}` };
        if (view instanceof View) {
            show(view, entry);
            return;
        }
        pending.push(entry);
        if (queued)
            return;
        queued = true;
        void Promise.resolve().then(flush);
    };
    const cleanup = () => {
        if (disposed)
            return;
        disposed = true;
        source.off(ListView.itemLoadingEvent, onItemLoading);
        source.off('unloaded', cleanup);
        pending.length = 0;
        for (const row of rows)
            releaseRow(row);
    };
    source.on(ListView.itemLoadingEvent, onItemLoading);
    source.on('unloaded', cleanup);
    return cleanup;
}
import { errorCode as joltErrorCode } from './core/error-code.js'
//# sourceMappingURL=items.js.map