/**
 * Slide transitions. Each effect covers the stage with strips or blocks that
 * show the next image and animates them in. When every piece has finished the
 * returned promise resolves and the caller swaps the slides.
 */
import { animate } from './tween.js';
import { createEl, css, cssUrl, shuffle } from './utils.js';
import { TRANSITIONS } from './defaults.js';

const KNOWN = new Set([
	...TRANSITIONS,
	'strip-down',
	'strip-left-right-up',
	'strip-up-down-right',
]);

/** Horizontal mirror of each directional effect, used in RTL mode. */
const RTL_MIRROR = {
	'strip-up-right': 'strip-up-left',
	'strip-up-left': 'strip-up-right',
	'strip-down': 'strip-down-left',
	'strip-down-right': 'strip-down-left',
	'strip-down-left': 'strip-down-right',
	'strip-up-down': 'strip-up-down-left',
	'strip-up-down-right': 'strip-up-down-left',
	'strip-up-down-left': 'strip-up-down-right',
	'slide-in-right': 'slide-in-left',
	'slide-in-left': 'slide-in-right',
	'left-curtain': 'right-curtain',
	'right-curtain': 'left-curtain',
	'strip-left-fade': 'strip-right-fade',
	'strip-right-fade': 'strip-left-fade',
};

/**
 * Normalise an effect name: trims, lower-cases, maps the `slice-*` spelling
 * used in old demos to `strip-*`, mirrors it for RTL and falls back to `fade`
 * for unknown names.
 * @param {string} name
 * @param {boolean} [rtl]
 */
export function normalizeEffect(name, rtl = false) {
	let fx = String(name || '').trim().toLowerCase().replace(/^slice-/, 'strip-');
	if (!KNOWN.has(fx)) fx = 'fade';
	if (rtl && RTL_MIRROR[fx]) fx = RTL_MIRROR[fx];
	return fx;
}

/**
 * Where an image is drawn inside a W×H box for a given fit mode.
 * @param {{width:number,height:number}|null} image natural size
 * @param {number} W
 * @param {number} H
 * @param {string} fit
 * @returns {{x:number,y:number,w:number,h:number}}
 */
export function imageGeometry(image, W, H, fit) {
	const iw = image && image.width;
	const ih = image && image.height;
	if (!iw || !ih || fit === 'fill') return { x: 0, y: 0, w: W, h: H };
	if (fit === 'none') return { x: 0, y: 0, w: iw, h: ih };
	const s = fit === 'contain' ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih);
	const w = iw * s;
	const h = ih * s;
	return { x: (W - w) / 2, y: (H - h) / 2, w, h };
}

/**
 * @typedef {Object} TransitionContext
 * @property {HTMLElement} layer   element the pieces are appended to
 * @property {number} width        stage width
 * @property {number} height       stage height
 * @property {string} src          image URL of the incoming slide
 * @property {{x:number,y:number,w:number,h:number}} geometry
 * @property {number} strips
 * @property {number} blockCols
 * @property {number} blockRows
 * @property {number} speed        animationSpeed in ms
 * @property {string|Function} easing
 * @property {boolean} rtl
 * @property {unknown} owner       tween owner, used to cancel
 */

function background(ctx, offsetX, offsetY) {
	const g = ctx.geometry;
	return {
		backgroundImage: cssUrl(ctx.src),
		backgroundRepeat: 'no-repeat',
		backgroundSize: g.w + 'px ' + g.h + 'px',
		backgroundPosition: g.x - offsetX + 'px ' + (g.y - offsetY) + 'px',
	};
}

/**
 * Columns (vertical=false) or rows (vertical=true) that together cover the
 * stage. Each starts collapsed (0 height for columns, 0 width for rows).
 */
function addStrips(ctx, vertical, count) {
	const total = vertical ? ctx.height : ctx.width;
	const n = Math.max(1, Math.min(Math.floor(count) || 1, total || 1));
	const size = Math.round(total / n);
	const pieces = [];
	for (let i = 0; i < n; i++) {
		const offset = size * i;
		const len = i === n - 1 ? total - offset : size;
		const el = createEl('div', 'iview-strip');
		css(el, vertical
			? { ...background(ctx, 0, offset), top: offset, left: 0, width: 0, height: len, opacity: 0 }
			: { ...background(ctx, offset, 0), left: offset, top: 0, width: len, height: 0, opacity: 0 });
		ctx.layer.appendChild(el);
		pieces.push({ el, len, offset });
	}
	return pieces;
}

/** A grid of blocks, returned as rows of columns. Mirrored per row in RTL. */
function addBlocks(ctx) {
	const cols = Math.max(1, Math.floor(ctx.blockCols) || 1);
	const rows = Math.max(1, Math.floor(ctx.blockRows) || 1);
	const bw = Math.round(ctx.width / cols);
	const bh = Math.round(ctx.height / rows);
	const grid = [];
	for (let r = 0; r < rows; r++) {
		const row = [];
		for (let c = 0; c < cols; c++) {
			const left = c * bw;
			const top = r * bh;
			const width = c === cols - 1 ? ctx.width - left : bw;
			const height = r === rows - 1 ? ctx.height - top : bh;
			const el = createEl('div', 'iview-block');
			css(el, { ...background(ctx, left, top), left, top, width, height, opacity: 0 });
			ctx.layer.appendChild(el);
			row.push({ el, left, top, width, height });
		}
		grid.push(ctx.rtl ? row.reverse() : row);
	}
	return grid;
}

function single(ctx, styles) {
	const el = createEl('div', 'iview-strip');
	css(el, { ...background(ctx, 0, 0), left: 0, top: 0, width: ctx.width, height: ctx.height, opacity: 0, ...styles });
	ctx.layer.appendChild(el);
	return el;
}

/**
 * Run a transition effect.
 * @param {string} fx normalised effect name (see normalizeEffect)
 * @param {TransitionContext} ctx
 * @returns {Promise<void>}
 */
export function runTransition(fx, ctx) {
	const speed = ctx.speed;
	const easing = ctx.easing;
	const owner = ctx.owner;
	const run = (el, from, to, duration, delay, ease = easing) =>
		animate(el, from, to, { duration, delay, easing: ease, owner });
	const jobs = [];

	switch (fx) {
		case 'strip-up-right':
		case 'strip-up-left': {
			let strips = addStrips(ctx, false, ctx.strips);
			if (fx === 'strip-up-left') strips = strips.reverse();
			strips.forEach((s, i) => {
				css(s.el, { top: '', bottom: 0 });
				jobs.push(run(s.el, { height: 0, opacity: 0 }, { height: ctx.height, opacity: 1 }, speed, 100 + i * 50));
			});
			break;
		}

		case 'strip-down':
		case 'strip-down-right':
		case 'strip-down-left': {
			let strips = addStrips(ctx, false, ctx.strips);
			if (fx === 'strip-down-left') strips = strips.reverse();
			strips.forEach((s, i) => {
				jobs.push(run(s.el, { height: 0, opacity: 0 }, { height: ctx.height, opacity: 1 }, speed, 100 + i * 50));
			});
			break;
		}

		case 'strip-left-right':
		case 'strip-left-right-up':
		case 'strip-left-right-down': {
			let strips = addStrips(ctx, true, ctx.strips);
			if (fx === 'strip-left-right-down') strips = strips.reverse();
			strips.forEach((s, i) => {
				// Alternate rows grow from the left and from the right edge.
				if (i % 2 === 1) {
					css(s.el, { left: '', right: 0, backgroundPosition: '' });
					s.el.style.backgroundPosition = 'right ' + (ctx.width - ctx.geometry.x - ctx.geometry.w) + 'px top ' + (ctx.geometry.y - s.offset) + 'px';
				}
				jobs.push(run(s.el, { width: 0, opacity: 0 }, { width: ctx.width, opacity: 1 }, speed, 100 + i * 50));
			});
			break;
		}

		case 'strip-up-down':
		case 'strip-up-down-right':
		case 'strip-up-down-left': {
			let strips = addStrips(ctx, false, ctx.strips);
			if (fx === 'strip-up-down-left') strips = strips.reverse();
			strips.forEach((s, i) => {
				if (i % 2 === 1) css(s.el, { top: '', bottom: 0 });
				jobs.push(run(s.el, { height: 0, opacity: 0 }, { height: ctx.height, opacity: 1 }, speed, 100 + i * 50));
			});
			break;
		}

		case 'left-curtain':
		case 'right-curtain':
		case 'top-curtain':
		case 'bottom-curtain': {
			const horizontal = fx === 'left-curtain' || fx === 'right-curtain';
			let strips = addStrips(ctx, !horizontal, ctx.strips);
			if (fx === 'right-curtain' || fx === 'bottom-curtain') strips = strips.reverse();
			strips.forEach((s, i) => {
				if (horizontal) {
					css(s.el, { height: ctx.height });
					jobs.push(run(s.el, { width: 0, opacity: 0 }, { width: s.len, opacity: 1 }, speed, 100 + i * 50));
				} else {
					css(s.el, { width: ctx.width });
					jobs.push(run(s.el, { height: 0, opacity: 0 }, { height: s.len, opacity: 1 }, speed, 100 + i * 50));
				}
			});
			break;
		}

		case 'strip-left-fade':
		case 'strip-right-fade':
		case 'strip-top-fade':
		case 'strip-bottom-fade': {
			const horizontal = fx === 'strip-left-fade' || fx === 'strip-right-fade';
			let strips = addStrips(ctx, !horizontal, ctx.strips);
			if (fx === 'strip-right-fade' || fx === 'strip-bottom-fade') strips = strips.reverse();
			strips.forEach((s, i) => {
				css(s.el, horizontal ? { width: s.len, height: ctx.height } : { width: ctx.width, height: s.len });
				jobs.push(run(s.el, { opacity: 0 }, { opacity: 1 }, speed * 1.7, 100 + i * 35));
			});
			break;
		}

		case 'slide-in-up':
		case 'slide-in-down': {
			const el = single(ctx, {});
			const top = fx === 'slide-in-up' ? -ctx.height : ctx.height;
			jobs.push(run(el, { top, opacity: 0 }, { top: 0, opacity: 1 }, speed * 2, 0));
			break;
		}

		case 'zigzag-top':
		case 'zigzag-bottom':
		case 'zigzag-grow-top':
		case 'zigzag-grow-bottom':
		case 'zigzag-drop-top':
		case 'zigzag-drop-bottom': {
			const grid = addBlocks(ctx);
			let order = [];
			grid.forEach((row, r) => {
				order = order.concat(r % 2 === 1 ? row.slice().reverse() : row);
			});
			if (fx.endsWith('-bottom')) order.reverse();
			const grow = fx.startsWith('zigzag-grow');
			const drop = fx.startsWith('zigzag-drop');
			order.forEach((b, i) => {
				const delay = 100 + i * 20;
				if (grow) {
					jobs.push(run(b.el, { opacity: 0, width: 0, height: 0 }, { opacity: 1, width: b.width, height: b.height }, speed, delay));
				} else if (drop) {
					jobs.push(run(b.el, { opacity: 0, top: b.top - 50 }, { opacity: 1, top: b.top }, speed, delay));
				} else {
					jobs.push(run(b.el, { opacity: 0 }, { opacity: 1 }, speed * 2, delay, 'easeInOutExpo'));
				}
			});
			break;
		}

		case 'block-fade':
		case 'block-fade-reverse':
		case 'block-expand':
		case 'block-expand-reverse': {
			let grid = addBlocks(ctx);
			if (fx.endsWith('-reverse')) grid = grid.reverse().map((row) => row.slice().reverse());
			const rows = grid.length;
			const cols = grid[0].length;
			const expand = fx.startsWith('block-expand');
			// Diagonal wave from the first corner to the opposite one.
			for (let wave = 0; wave < cols + rows - 1; wave++) {
				for (let r = 0; r < rows; r++) {
					const c = wave - r;
					if (c < 0 || c >= cols) continue;
					const b = grid[r][c];
					const from = expand ? { opacity: 0, width: 0, height: 0 } : { opacity: 0 };
					const to = expand ? { opacity: 1, width: b.width, height: b.height } : { opacity: 1 };
					jobs.push(run(b.el, from, to, speed / 1.3, 100 + wave * 100));
				}
			}
			break;
		}

		case 'block-random':
		case 'block-expand-random':
		case 'block-drop-random': {
			const blocks = shuffle(addBlocks(ctx).flat());
			blocks.forEach((b, i) => {
				const delay = 100 + i * 20;
				if (fx === 'block-expand-random') {
					jobs.push(run(b.el, { opacity: 0, width: 0, height: 0 }, { opacity: 1, width: b.width, height: b.height }, speed, delay));
				} else if (fx === 'block-drop-random') {
					jobs.push(run(b.el, { opacity: 0, top: b.top - 50 }, { opacity: 1, top: b.top }, speed, delay));
				} else {
					jobs.push(run(b.el, { opacity: 0 }, { opacity: 1 }, speed, delay));
				}
			});
			break;
		}

		case 'slide-in-right':
		case 'slide-in-left':
		case 'fade':
		default: {
			const el = single(ctx, {});
			const left = fx === 'slide-in-right' ? ctx.width : fx === 'slide-in-left' ? -ctx.width : 0;
			jobs.push(run(el, { left, opacity: 0 }, { left: 0, opacity: 1 }, speed * 2, 0));
			break;
		}
	}

	return Promise.all(jobs).then(() => undefined);
}

/**
 * Fade a whole slide element in. Used for slides without an image, where
 * strips and blocks have nothing to draw.
 * @param {HTMLElement} el
 * @param {number} speed
 * @param {string|Function} easing
 * @param {unknown} owner
 */
export function fadeElementIn(el, speed, easing, owner) {
	return animate(el, { opacity: 0 }, { opacity: 1 }, { duration: speed * 2, easing, owner }).then(() => undefined);
}
