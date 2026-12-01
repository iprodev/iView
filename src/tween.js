/**
 * A tiny animation engine: one shared requestAnimationFrame loop drives every
 * running tween, so a 50-block transition costs one frame callback, not 50.
 */
import { css, raf, now } from './utils.js';
import { resolveEasing } from './easing.js';

/**
 * @typedef {Object} Tween
 * @property {HTMLElement} el
 * @property {Record<string, number>} from
 * @property {Record<string, number>} to
 * @property {number} start
 * @property {number} duration
 * @property {(t: number) => number} ease
 * @property {unknown} owner
 * @property {(finished: boolean) => void} resolve
 */

/** @type {Set<Tween>} */
const active = new Set();
let scheduled = false;

function schedule() {
	if (scheduled || !active.size) return;
	scheduled = true;
	raf(tick);
}

function tick() {
	scheduled = false;
	const t = now();
	for (const tw of Array.from(active)) step(tw, t);
	schedule();
}

function apply(tw, progress) {
	const styles = {};
	for (const key in tw.to) {
		styles[key] = tw.from[key] + (tw.to[key] - tw.from[key]) * progress;
	}
	css(tw.el, styles);
}

function step(tw, t) {
	if (!active.has(tw) || t < tw.start) return;
	const p = tw.duration > 0 ? Math.min(1, (t - tw.start) / tw.duration) : 1;
	apply(tw, p >= 1 ? 1 : tw.ease(p));
	if (p >= 1) {
		active.delete(tw);
		tw.resolve(true);
	}
}

function readNumber(el, key) {
	const inline = parseFloat(el.style[key]);
	if (Number.isFinite(inline)) return inline;
	if (typeof getComputedStyle === 'function') {
		const computed = parseFloat(getComputedStyle(el)[key]);
		if (Number.isFinite(computed)) return computed;
	}
	return key === 'opacity' ? 1 : 0;
}

/**
 * Animate numeric style properties of an element.
 *
 * `from` values are applied immediately (even while waiting for `delay`), so
 * the element is in its start state right away. Missing `from` values are read
 * from the element. Numbers are written as px, except unitless properties.
 *
 * @param {HTMLElement} el
 * @param {Record<string, number>|null} from
 * @param {Record<string, number>} to
 * @param {{duration?: number, easing?: string|((t:number)=>number), delay?: number, owner?: unknown}} [opts]
 * @returns {Promise<boolean>} resolves `true` when finished, `false` if stopped early.
 */
export function animate(el, from, to, opts = {}) {
	const duration = Math.max(0, opts.duration ?? 400);
	const delay = Math.max(0, opts.delay ?? 0);
	const start = {};
	for (const key in to) {
		start[key] = from && from[key] !== undefined ? from[key] : readNumber(el, key);
	}
	if (from) css(el, from);

	// Finish any tween already driving the same properties on this element.
	for (const tw of active) {
		if (tw.el === el && Object.keys(tw.to).some((k) => k in to)) {
			active.delete(tw);
			tw.resolve(false);
		}
	}

	return new Promise((resolve) => {
		/** @type {Tween} */
		const tw = {
			el,
			from: start,
			to,
			start: now() + delay,
			duration,
			ease: resolveEasing(opts.easing),
			owner: opts.owner,
			resolve,
		};
		if (duration === 0 && delay === 0) {
			apply(tw, 1);
			resolve(true);
			return;
		}
		active.add(tw);
		schedule();
	});
}

/**
 * Stop every tween that belongs to `owner` (or animates `owner` if it is an
 * element). With `jumpToEnd`, the end state is applied first.
 * @param {unknown} owner
 * @param {boolean} [jumpToEnd]
 */
export function stop(owner, jumpToEnd = false) {
	for (const tw of Array.from(active)) {
		if (tw.owner === owner || tw.el === owner) {
			if (jumpToEnd) apply(tw, 1);
			active.delete(tw);
			tw.resolve(false);
		}
	}
}

/** Number of tweens currently running (useful for tests). */
export function runningCount(owner) {
	let n = 0;
	for (const tw of active) if (owner === undefined || tw.owner === owner) n++;
	return n;
}
