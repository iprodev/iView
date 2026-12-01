/**
 * Small DOM and data helpers shared by the iView modules.
 */

const UNITLESS = new Set(['opacity', 'zIndex', 'flexGrow', 'flexShrink', 'order', 'scale']);

/**
 * Apply inline styles. Numeric values get a `px` suffix unless the
 * property is unitless (e.g. opacity).
 * @param {HTMLElement} el
 * @param {Record<string, string|number|null|undefined>} styles
 */
export function css(el, styles) {
	for (const key in styles) {
		const value = styles[key];
		if (value === null || value === undefined || value === '') {
			el.style[key] = '';
		} else if (typeof value === 'number' && !UNITLESS.has(key)) {
			el.style[key] = value + 'px';
		} else {
			el.style[key] = String(value);
		}
	}
	return el;
}

/**
 * Create an element with an optional class name, attributes and children.
 * @param {string} tag
 * @param {string} [className]
 * @param {Record<string, string|number|boolean>} [attrs]
 * @param {(Node|string)[]} [children]
 * @returns {HTMLElement}
 */
export function createEl(tag, className, attrs, children) {
	const el = document.createElement(tag);
	if (className) el.className = className;
	if (attrs) {
		for (const name in attrs) {
			const value = attrs[name];
			if (value === false || value === null || value === undefined) continue;
			el.setAttribute(name, value === true ? '' : String(value));
		}
	}
	if (children) {
		for (const child of children) {
			el.append(child);
		}
	}
	return el;
}

/**
 * Read the first attribute that is present on the element.
 * @param {Element} el
 * @param {...string} names
 * @returns {string|null}
 */
export function attr(el, ...names) {
	for (const name of names) {
		if (el.hasAttribute(name)) return el.getAttribute(name);
	}
	return null;
}

/**
 * Read a slide setting. Supports the v3 attribute form (`data-iview-image`)
 * and the legacy v2 form (`data-iview:image`).
 * @param {Element} el
 * @param {string} key
 * @returns {string|null}
 */
export function slideAttr(el, key) {
	const value = attr(el, 'data-iview-' + key, 'data-iview:' + key);
	return value === null ? null : value.trim();
}

/**
 * Parse a number, falling back when the value is missing or not numeric.
 * @param {unknown} value
 * @param {number} [fallback]
 */
export function toNumber(value, fallback) {
	if (value === null || value === undefined || value === '') return fallback;
	const n = typeof value === 'number' ? value : parseFloat(String(value));
	return Number.isFinite(n) ? n : fallback;
}

/**
 * Unbiased Fisher-Yates shuffle. Returns a new array.
 * @template T
 * @param {T[]} input
 * @returns {T[]}
 */
export function shuffle(input) {
	const arr = input.slice();
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		const tmp = arr[i];
		arr[i] = arr[j];
		arr[j] = tmp;
	}
	return arr;
}

/**
 * Pick a random item from an array.
 * @template T
 * @param {T[]} arr
 * @returns {T}
 */
export function pick(arr) {
	return arr[Math.floor(Math.random() * arr.length)];
}

export function clamp(value, min, max) {
	return Math.min(max, Math.max(min, value));
}

/** Split a comma separated list and normalise each entry. */
export function splitList(value) {
	if (!value) return [];
	return String(value)
		.split(',')
		.map((s) => s.trim().toLowerCase())
		.filter(Boolean);
}

export function prefersReducedMotion() {
	return typeof window !== 'undefined' &&
		typeof window.matchMedia === 'function' &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const raf = typeof requestAnimationFrame === 'function'
	? (cb) => requestAnimationFrame(cb)
	: (cb) => setTimeout(() => cb(now()), 16);

export const caf = typeof cancelAnimationFrame === 'function'
	? (id) => cancelAnimationFrame(id)
	: (id) => clearTimeout(id);

export function now() {
	return typeof performance !== 'undefined' && typeof performance.now === 'function'
		? performance.now()
		: Date.now();
}

/**
 * Resolve an element from an element, a selector or a jQuery-like object.
 * @param {string|Element|{0?: Element}} target
 * @returns {HTMLElement|null}
 */
export function resolveElement(target) {
	if (!target) return null;
	if (typeof target === 'string') return document.querySelector(target);
	if (target.nodeType === 1) return /** @type {HTMLElement} */ (target);
	if (target[0] && target[0].nodeType === 1) return target[0];
	return null;
}

/** Escape a value for use inside a CSS `url("...")`. */
export function cssUrl(src) {
	return 'url("' + String(src).replace(/["\\\n\r]/g, (c) => '\\' + c.charCodeAt(0).toString(16) + ' ') + '")';
}
