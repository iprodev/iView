/**
 * The countdown timer: an SVG pie, an SVG ring ("360Bar") or a plain bar.
 * Replaces the Raphael.js dependency of v2. It is also the play/pause button.
 */
import { createEl, css, toNumber } from './utils.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs) {
	const el = document.createElementNS(SVG_NS, tag);
	for (const name in attrs) el.setAttribute(name, String(attrs[name]));
	return el;
}

/**
 * Normalise the `timer` option.
 * @returns {'pie'|'360bar'|'bar'|null}
 */
export function timerType(value) {
	if (value === false || value === null || value === undefined) return null;
	const t = String(value).trim().toLowerCase();
	if (t === 'pie' || t === '360bar' || t === 'bar') return t;
	return null; // 'none', '', 'false', or unknown
}

export class Timer {
	/**
	 * @param {HTMLElement} root     slider root, the timer is appended to it
	 * @param {Object} o             resolved iView options
	 * @param {'pie'|'360bar'|'bar'} type
	 * @param {boolean} rtl
	 */
	constructor(root, o, type, rtl) {
		this.type = type;
		this.o = o;
		this.rtl = rtl;
		this.progress = -1;
		this.el = createEl('div', 'iview-timer iview-timer-' + type, {
			role: 'button',
			tabindex: '0',
		});
		this._build();
		this.setPosition();
		this.set(0);
		root.appendChild(this.el);
	}

	_build() {
		const o = this.o;
		const padding = toNumber(o.timerPadding, 0);
		const stroke = toNumber(o.timerStroke, 0);
		css(this.el, { opacity: o.timerOpacity });

		if (this.type === 'bar') {
			const width = typeof o.timerDiameter === 'string' && /%$/.test(o.timerDiameter.trim())
				? o.timerDiameter.trim()
				: toNumber(o.timerDiameter, 30);
			css(this.el, {
				width,
				height: stroke,
				padding,
				background: o.timerBg,
				border: toNumber(o.timerBarStroke, 0) + 'px ' + o.timerBarStrokeStyle + ' ' + o.timerBarStrokeColor,
			});
			this.bar = createEl('div', 'iview-timer-bar');
			css(this.bar, { width: 0, height: stroke, background: o.timerColor });
			this.el.appendChild(this.bar);
			return;
		}

		const diameter = toNumber(o.timerDiameter, 30);
		const r = diameter / 2;
		const ring = this.type === '360bar' ? stroke : 0;
		const size = diameter + padding * 2 + ring * 2;
		const c = size / 2;
		css(this.el, { width: size, height: size });

		const svg = svgEl('svg', {
			width: size,
			height: size,
			viewBox: '0 0 ' + size + ' ' + size,
			'aria-hidden': 'true',
			focusable: 'false',
		});

		if (this.type === 'pie') {
			svg.appendChild(svgEl('circle', { cx: c, cy: c, r: Math.max(0, c - 1), fill: o.timerBg }));
			this.path = svgEl('path', { fill: o.timerColor, d: '' });
			this.radius = Math.max(0, r - 1);
			this.center = c;
			svg.appendChild(this.path);
		} else {
			// 360bar: a background ring with a progress arc on top.
			svg.appendChild(svgEl('circle', {
				cx: c,
				cy: c,
				r,
				fill: 'none',
				stroke: o.timerBg,
				'stroke-width': stroke + padding * 2,
			}));
			this.circumference = 2 * Math.PI * r;
			this.arc = svgEl('circle', {
				cx: c,
				cy: c,
				r,
				fill: 'none',
				stroke: o.timerColor,
				'stroke-width': stroke,
				'stroke-linecap': 'round',
				'stroke-dasharray': this.circumference,
				'stroke-dashoffset': this.circumference,
				transform: 'rotate(-90 ' + c + ' ' + c + ')',
			});
			svg.appendChild(this.arc);
		}
		this.el.appendChild(svg);
	}

	/** Position the timer from `timerPosition`, `timerX` and `timerY`. */
	setPosition() {
		const o = this.o;
		const x = toNumber(o.timerX, 0);
		const y = toNumber(o.timerY, 0);
		const half = this.type === 'bar' ? 0 : toNumber(o.timerDiameter, 30) / 2;
		const styles = { top: '', bottom: '', left: '', right: '' };
		for (let part of String(o.timerPosition || 'top-right').toLowerCase().split('-')) {
			part = part.trim();
			if (this.rtl && part === 'left') part = 'right';
			else if (this.rtl && part === 'right') part = 'left';
			if (part === 'top') {
				styles.top = y;
				styles.bottom = '';
			} else if (part === 'middle') {
				styles.top = 'calc(50% + ' + (y - half) + 'px)';
				styles.bottom = '';
			} else if (part === 'bottom') {
				styles.bottom = y;
				styles.top = '';
			} else if (part === 'left') {
				styles.left = x;
				styles.right = '';
			} else if (part === 'center') {
				styles.left = 'calc(50% + ' + (x - half) + 'px)';
				styles.right = '';
			} else if (part === 'right') {
				styles.right = x;
				styles.left = '';
			}
		}
		css(this.el, styles);
	}

	/** @param {number} p progress between 0 and 1 */
	set(p) {
		p = Math.max(0, Math.min(1, p));
		if (p === this.progress) return;
		this.progress = p;
		if (this.type === 'bar') {
			this.bar.style.width = p * 100 + '%';
		} else if (this.type === 'pie') {
			this.path.setAttribute('d', pieSegment(this.center, this.center, this.radius, p));
		} else {
			this.arc.setAttribute('stroke-dashoffset', String(this.circumference * (1 - p)));
			this.arc.style.visibility = p === 0 ? 'hidden' : '';
		}
	}

	/** Reflect the play state in the class, title and accessible label. */
	setPaused(paused, labels) {
		this.el.classList.toggle('paused', paused);
		const label = paused ? labels.play : labels.pause;
		this.el.setAttribute('title', label);
		this.el.setAttribute('aria-label', label);
	}

	setVisible(visible) {
		this.el.style.opacity = visible ? String(this.o.timerOpacity) : '0';
	}

	destroy() {
		this.el.remove();
	}
}

/** SVG path for a pie slice that starts at 12 o'clock and runs clockwise. */
export function pieSegment(cx, cy, r, p) {
	if (p <= 0 || r <= 0) return '';
	if (p >= 0.9999) {
		return 'M' + cx + ',' + (cy - r) + 'A' + r + ',' + r + ' 0 1,1 ' + (cx - 0.01) + ',' + (cy - r) + 'Z';
	}
	const angle = p * 2 * Math.PI - Math.PI / 2;
	const x = cx + r * Math.cos(angle);
	const y = cy + r * Math.sin(angle);
	const large = p > 0.5 ? 1 : 0;
	return 'M' + cx + ',' + cy + 'L' + cx + ',' + (cy - r) + 'A' + r + ',' + r + ' 0 ' + large + ',1 ' + x.toFixed(3) + ',' + y.toFixed(3) + 'Z';
}
