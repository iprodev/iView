/**
 * Easing functions. Each takes progress `t` in [0, 1] and returns the eased
 * value. Names match the classic jQuery Easing plugin so v2 options such as
 * `easing: 'easeOutQuad'` or `data-easing="easeInOutElastic"` keep working.
 *
 * Also accepted: CSS keywords (`ease`, `ease-in`, `ease-out`, `ease-in-out`,
 * `linear`), `cubic-bezier(x1, y1, x2, y2)` strings and plain functions.
 */

const PI = Math.PI;
const c1 = 1.70158;
const c2 = c1 * 1.525;
const c3 = c1 + 1;
const c4 = (2 * PI) / 3;
const c5 = (2 * PI) / 4.5;

function bounceOut(t) {
	const n1 = 7.5625;
	const d1 = 2.75;
	if (t < 1 / d1) return n1 * t * t;
	if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
	if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
	return n1 * (t -= 2.625 / d1) * t + 0.984375;
}

/** @type {Record<string, (t: number) => number>} */
export const easings = {
	linear: (t) => t,
	swing: (t) => 0.5 - Math.cos(t * PI) / 2,

	easeInQuad: (t) => t * t,
	easeOutQuad: (t) => 1 - (1 - t) * (1 - t),
	easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),

	easeInCubic: (t) => t * t * t,
	easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
	easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),

	easeInQuart: (t) => t * t * t * t,
	easeOutQuart: (t) => 1 - Math.pow(1 - t, 4),
	easeInOutQuart: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),

	easeInQuint: (t) => t * t * t * t * t,
	easeOutQuint: (t) => 1 - Math.pow(1 - t, 5),
	easeInOutQuint: (t) => (t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2),

	easeInSine: (t) => 1 - Math.cos((t * PI) / 2),
	easeOutSine: (t) => Math.sin((t * PI) / 2),
	easeInOutSine: (t) => -(Math.cos(PI * t) - 1) / 2,

	easeInExpo: (t) => (t === 0 ? 0 : Math.pow(2, 10 * t - 10)),
	easeOutExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
	easeInOutExpo: (t) =>
		t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2,

	easeInCirc: (t) => 1 - Math.sqrt(1 - t * t),
	easeOutCirc: (t) => Math.sqrt(1 - Math.pow(t - 1, 2)),
	easeInOutCirc: (t) =>
		t < 0.5 ? (1 - Math.sqrt(1 - Math.pow(2 * t, 2))) / 2 : (Math.sqrt(1 - Math.pow(-2 * t + 2, 2)) + 1) / 2,

	easeInElastic: (t) =>
		t === 0 ? 0 : t === 1 ? 1 : -Math.pow(2, 10 * t - 10) * Math.sin((t * 10 - 10.75) * c4),
	easeOutElastic: (t) =>
		t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1,
	easeInOutElastic: (t) =>
		t === 0
			? 0
			: t === 1
				? 1
				: t < 0.5
					? -(Math.pow(2, 20 * t - 10) * Math.sin((20 * t - 11.125) * c5)) / 2
					: (Math.pow(2, -20 * t + 10) * Math.sin((20 * t - 11.125) * c5)) / 2 + 1,

	easeInBack: (t) => c3 * t * t * t - c1 * t * t,
	easeOutBack: (t) => 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2),
	easeInOutBack: (t) =>
		t < 0.5
			? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
			: (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2,

	easeInBounce: (t) => 1 - bounceOut(1 - t),
	easeOutBounce: bounceOut,
	easeInOutBounce: (t) => (t < 0.5 ? (1 - bounceOut(1 - 2 * t)) / 2 : (1 + bounceOut(2 * t - 1)) / 2),
};

/**
 * Build an easing function from cubic-bezier control points
 * (same curve as the CSS `cubic-bezier()` timing function).
 */
export function cubicBezier(x1, y1, x2, y2) {
	const cx = 3 * x1;
	const bx = 3 * (x2 - x1) - cx;
	const ax = 1 - cx - bx;
	const cy = 3 * y1;
	const by = 3 * (y2 - y1) - cy;
	const ay = 1 - cy - by;
	const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
	const sampleY = (t) => ((ay * t + by) * t + cy) * t;
	const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;

	function solveX(x) {
		let t = x;
		for (let i = 0; i < 8; i++) {
			const err = sampleX(t) - x;
			if (Math.abs(err) < 1e-6) return t;
			const d = sampleDX(t);
			if (Math.abs(d) < 1e-6) break;
			t -= err / d;
		}
		let lo = 0;
		let hi = 1;
		t = x;
		while (lo < hi) {
			const v = sampleX(t);
			if (Math.abs(v - x) < 1e-6) return t;
			if (x > v) lo = t;
			else hi = t;
			t = (hi - lo) / 2 + lo;
			if (hi - lo < 1e-7) break;
		}
		return t;
	}

	return (t) => (t <= 0 ? 0 : t >= 1 ? 1 : sampleY(solveX(t)));
}

const CSS_KEYWORDS = {
	ease: [0.25, 0.1, 0.25, 1],
	'ease-in': [0.42, 0, 1, 1],
	'ease-out': [0, 0, 0.58, 1],
	'ease-in-out': [0.42, 0, 0.58, 1],
};

const lowerCaseIndex = new Map();
function indexEasings() {
	lowerCaseIndex.clear();
	for (const name in easings) lowerCaseIndex.set(name.toLowerCase(), easings[name]);
}
indexEasings();

const bezierCache = new Map();

/**
 * Resolve an easing option into a function. Unknown names fall back to
 * `fallback` (or `easeOutQuad`) instead of throwing.
 * @param {string|((t:number)=>number)|undefined|null} value
 * @param {string} [fallback]
 * @returns {(t: number) => number}
 */
export function resolveEasing(value, fallback = 'easeOutQuad') {
	if (typeof value === 'function') return value;
	if (typeof value === 'string') {
		const key = value.trim();
		if (easings[key]) return easings[key];
		const lower = key.toLowerCase();
		if (lowerCaseIndex.size !== Object.keys(easings).length) indexEasings();
		if (lowerCaseIndex.has(lower)) return lowerCaseIndex.get(lower);
		if (CSS_KEYWORDS[lower]) return cubicBezier(...CSS_KEYWORDS[lower]);
		const m = /^cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)$/i.exec(key);
		if (m) {
			if (!bezierCache.has(lower)) bezierCache.set(lower, cubicBezier(+m[1], +m[2], +m[3], +m[4]));
			return bezierCache.get(lower);
		}
	}
	return fallback === null ? easings.easeOutQuad : resolveEasing(fallback, null);
}
