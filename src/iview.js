/*!
 * iView Slider v3.0.0
 * Image & content slider with animated captions, video slides and RTL support.
 * https://github.com/iprodev/iview
 *
 * Copyright (c) 2012-2026 Hemin Chawroka Yekshava (iProDev)
 * Released under the MIT license
 */
import { defaults, TRANSITIONS, CAPTION_EFFECTS } from './defaults.js';
import { easings, resolveEasing } from './easing.js';
import { animate, stop as stopTweens } from './tween.js';
import { normalizeEffect, imageGeometry, runTransition, fadeElementIn } from './transitions.js';
import { Timer, timerType } from './timer.js';
import {
	attr,
	caf,
	createEl,
	css,
	now,
	pick,
	prefersReducedMotion,
	raf,
	resolveElement,
	slideAttr,
	splitList,
	toNumber,
} from './utils.js';

const VERSION = '3.0.0';

/** @type {WeakMap<HTMLElement, IView>} */
const instances = new WeakMap();

/** @type {Map<string, Promise<LoadedImage>>} */
const imageCache = new Map();

/**
 * @typedef {Object} LoadedImage
 * @property {string} src
 * @property {boolean} ok
 * @property {number} width
 * @property {number} height
 */

/** Option callback for each event name. */
const CALLBACKS = {
	beforeChange: 'onBeforeChange',
	afterChange: 'onAfterChange',
	load: 'onAfterLoad',
	lastSlide: 'onLastSlide',
	end: 'onSlideShowEnd',
	pause: 'onPause',
	play: 'onPlay',
};

const CAPTION_RTL_MIRROR = {
	wipeleft: 'wiperight',
	wiperight: 'wipeleft',
	expandleft: 'expandright',
	expandright: 'expandleft',
};

/**
 * Load an image once and report its natural size. Never rejects: a broken
 * image resolves with `ok: false` and the slide is shown without it.
 * @param {string} src
 * @returns {Promise<LoadedImage>}
 */
function loadImage(src) {
	if (imageCache.has(src)) return imageCache.get(src);
	const promise = new Promise((resolve) => {
		const img = new Image();
		let settled = false;
		const finish = (ok) => {
			if (settled) return;
			settled = true;
			resolve({ src, ok, width: img.naturalWidth || 0, height: img.naturalHeight || 0 });
		};
		img.onload = () => {
			if (typeof img.decode === 'function') img.decode().then(() => finish(true), () => finish(true));
			else finish(true);
		};
		img.onerror = () => finish(false);
		img.decoding = 'async';
		img.src = src;
	});
	imageCache.set(src, promise);
	return promise;
}

/** Normalise user options: defaults, legacy aliases and types. */
function normalizeOptions(options) {
	const o = { ...defaults, ...(options || {}) };
	// v2 documented `onSlideshowEnd` but the code read `onSlideShowEnd` (#19).
	if (options && typeof options.onSlideshowEnd === 'function' && typeof options.onSlideShowEnd !== 'function') {
		o.onSlideShowEnd = options.onSlideshowEnd;
	}
	for (const key of ['strips', 'blockCols', 'blockRows', 'animationSpeed', 'pauseTime', 'captionSpeed', 'captionOpacity', 'startSlide', 'directionNavHoverOpacity', 'controlNavHoverOpacity', 'tooltipX', 'tooltipY', 'timerOpacity']) {
		o[key] = toNumber(o[key], defaults[key]);
	}
	o.pauseTime = Math.max(1, o.pauseTime);
	o.animationSpeed = Math.max(0, o.animationSpeed);
	o.captionSpeed = Math.max(0, o.captionSpeed);
	return o;
}

/**
 * Resolve a caption coordinate: a number, a percentage of the stage, or
 * `center` (also the default when the attribute is missing).
 */
function captionPosition(value, total, outer) {
	if (value === null || value === undefined || value === '' || String(value).trim().toLowerCase() === 'center') {
		return (total - outer) / 2;
	}
	const s = String(value).trim();
	if (s.endsWith('%')) return (total * parseFloat(s)) / 100;
	return toNumber(s, (total - outer) / 2);
}

/** Records original attributes and styles so destroy() can restore them. */
class Restorer {
	constructor() {
		/** @type {Map<Element, Map<string, string|null>>} */
		this.attrs = new Map();
	}

	save(el, name) {
		let map = this.attrs.get(el);
		if (!map) {
			map = new Map();
			this.attrs.set(el, map);
		}
		if (!map.has(name)) map.set(name, el.getAttribute(name));
	}

	set(el, name, value) {
		this.save(el, name);
		el.setAttribute(name, value);
	}

	style(el, styles) {
		this.save(el, 'style');
		css(el, styles);
	}

	addClass(el, ...names) {
		this.save(el, 'class');
		el.classList.add(...names);
	}

	restore() {
		for (const [el, map] of this.attrs) {
			for (const [name, value] of map) {
				if (value === null) el.removeAttribute(name);
				else el.setAttribute(name, value);
			}
		}
		this.attrs.clear();
	}
}

export class IView {
	/**
	 * @param {string|HTMLElement} target element or selector
	 * @param {Partial<typeof defaults>} [options]
	 */
	constructor(target, options) {
		const root = resolveElement(target);
		if (!root) throw new Error('iView: element not found: ' + target);
		const existing = instances.get(root);
		if (existing) existing.destroy();

		this.root = root;
		this.options = normalizeOptions(options);
		this.index = 0;
		this.total = 0;
		this.width = 0;
		this.height = 0;
		this.scale = 1;
		this.rtl = false;
		this.timer = null;

		/** @type {Record<string, Set<Function>>} */
		this._handlers = {};
		this._restore = new Restorer();
		this._cleanups = [];
		this._timeouts = new Set();
		this._fxOwner = {};
		this._captionOwner = {};
		this._uiOwner = {};
		this._frame = null;
		this._elapsed = 0;
		this._duration = this.options.pauseTime;
		this._lastTick = 0;
		this._lastAvail = -1;
		this._destroyed = false;
		this._state = {
			paused: !this.options.autoAdvance,
			hover: false,
			hidden: false,
			video: false,
			busy: true,
		};

		instances.set(root, this);
		this._init();
	}

	// ------------------------------------------------------------------ setup

	_init() {
		const o = this.options;
		const root = this.root;
		const R = this._restore;

		const direction = typeof getComputedStyle === 'function' ? getComputedStyle(root).direction : '';
		this.rtl = o.rtl === 'auto' ? direction === 'rtl' : !!o.rtl;
		this.reduced = o.reducedMotion === 'auto' ? prefersReducedMotion() : !!o.reducedMotion;

		R.addClass(root, 'iview', 'iview-loading');
		if (this.rtl) {
			R.addClass(root, 'iview-rtl');
			if (direction !== 'rtl') R.set(root, 'dir', 'rtl');
		}
		if (typeof getComputedStyle === 'function' && getComputedStyle(root).position === 'static') {
			R.style(root, { position: 'relative' });
		}
		R.set(root, 'role', 'region');
		R.set(root, 'aria-roledescription', 'carousel');
		if (!root.hasAttribute('aria-label') && !root.hasAttribute('aria-labelledby')) {
			R.set(root, 'aria-label', o.ariaLabel);
		}
		if (o.keyboardNav && !root.hasAttribute('tabindex')) R.set(root, 'tabindex', '0');
		R.save(root, 'style');
		root.style.setProperty('--iview-direction-nav-opacity', String(o.directionNavHoverOpacity));
		root.style.setProperty('--iview-control-nav-opacity', String(o.controlNavHoverOpacity));

		// Move the slides into the stage. Nodes are moved (not re-parsed), so
		// event listeners and form state inside slides survive.
		this._originalNodes = Array.from(root.childNodes);
		this.stage = createEl('div', 'iviewSlider', { 'aria-live': 'off' });
		for (const node of this._originalNodes) this.stage.appendChild(node);
		root.appendChild(this.stage);

		const slideEls = Array.from(this.stage.children);
		this.total = slideEls.length;
		this._slides = slideEls.map((el, i) => this._setupSlide(el, i));

		if (!this.total) {
			if (typeof console !== 'undefined') console.warn('iView: no slides found in', root);
			while (this.stage.firstChild) root.insertBefore(this.stage.firstChild, this.stage);
			this.stage.remove();
			this.stage = null;
			R.restore();
			this._destroyed = true;
			instances.delete(root);
			return;
		}

		// Design size: options, else the element's CSS size, else the first image.
		const cs = getComputedStyle(root);
		const cw = root.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
		const ch = root.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
		const hasBox = cw > 0 && ch > 0;
		this.width = toNumber(o.width, 0) || (hasBox ? cw : 0);
		this.height = toNumber(o.height, 0) || (hasBox ? ch : 0);
		if (this.width && this.height) this._layout();

		let start = o.randomStart ? Math.floor(Math.random() * this.total) : Math.floor(o.startSlide) || 0;
		this.index = Math.min(Math.max(0, start), this.total - 1);

		this._preloader = createEl('div', 'iview-preloader', { 'aria-hidden': 'true' });
		this._preloaderBar = createEl('div');
		this._preloader.appendChild(this._preloaderBar);
		root.appendChild(this._preloader);

		this._bindEvents();
		this._preload();
	}

	/** Parse a slide element and prepare its image, captions, video and link. */
	_setupSlide(el, i) {
		const R = this._restore;
		const o = this.options;
		const slide = {
			el,
			index: i,
			image: slideAttr(el, 'image'),
			thumbnail: slideAttr(el, 'thumbnail'),
			transition: slideAttr(el, 'transition'),
			easing: slideAttr(el, 'easing'),
			pauseTime: toNumber(slideAttr(el, 'pausetime'), null),
			type: (slideAttr(el, 'type') || '').toLowerCase(),
			link: slideAttr(el, 'link'),
			target: slideAttr(el, 'target'),
			alt: slideAttr(el, 'alt') || '',
			usemap: slideAttr(el, 'usemap'),
			autoplay: slideAttr(el, 'autoplay') !== null && slideAttr(el, 'autoplay') !== 'false',
			captions: [],
			video: null,
			imgEl: null,
			linkEl: null,
		};

		R.addClass(el, 'iview-slide');
		R.style(el, { display: 'none' });
		R.set(el, 'role', 'group');
		R.set(el, 'aria-roledescription', 'slide');
		if (!el.hasAttribute('aria-label')) {
			R.set(el, 'aria-label', o.slideLabel.replace('{n}', String(i + 1)).replace('{total}', String(this.total || i + 1)));
		}

		if (slide.type === 'video') this._setupVideo(slide);

		if (slide.image) {
			slide.imgEl = createEl('img', 'iview-slide-image', {
				alt: slide.alt,
				draggable: 'false',
				decoding: 'async',
				usemap: slide.usemap || false,
			});
			css(slide.imgEl, {
				objectFit: o.imageFit,
				objectPosition: o.imageFit === 'none' ? '0 0' : '',
			});
			el.insertBefore(slide.imgEl, el.firstChild);
		}

		if (slide.link && !slide.video) {
			slide.linkEl = createEl('a', 'iview-link', {
				href: slide.link,
				target: slide.target || false,
				rel: slide.target === '_blank' ? 'noopener noreferrer' : false,
				'aria-label': slide.alt || el.getAttribute('aria-label') || slide.link,
			});
			el.insertBefore(slide.linkEl, slide.imgEl ? slide.imgEl.nextSibling : el.firstChild);
		}

		for (const cap of el.querySelectorAll('.iview-caption')) {
			if (slide.video && slide.video.panel.contains(cap)) continue;
			const contain = createEl('div', 'caption-contain');
			while (cap.firstChild) contain.appendChild(cap.firstChild);
			cap.appendChild(contain);
			R.save(cap, 'style');
			slide.captions.push({
				el: cap,
				contain,
				cssText: cap.style.cssText,
				fx: (attr(cap, 'data-transition') || 'fade').trim().toLowerCase(),
				speed: toNumber(attr(cap, 'data-speed'), null),
				easing: attr(cap, 'data-easing'),
				x: attr(cap, 'data-x'),
				y: attr(cap, 'data-y'),
				width: toNumber(attr(cap, 'data-width'), null),
				height: toNumber(attr(cap, 'data-height'), null),
			});
			css(cap, { opacity: 0 });
		}

		return slide;
	}

	/** Move the slide's media (iframe, video...) into a drop-down panel. */
	_setupVideo(slide) {
		const R = this._restore;
		const media = Array.from(slide.el.children).find((c) => !c.classList.contains('iview-caption'));
		if (!media) return;
		const label = this.options.closeLabel;
		const panel = createEl('div', 'iview-video-show');
		const container = createEl('div', 'iview-video-container');
		const close = createEl('a', 'iview-video-close', {
			role: 'button',
			tabindex: '0',
			title: label,
			'aria-label': label,
			'data-action': 'close-video',
		}, ['˟']);
		const placeholder = document.createComment('iview-video');
		media.parentNode.insertBefore(placeholder, media);
		container.append(close, media);
		panel.appendChild(container);
		css(panel, { display: 'none' });
		slide.el.appendChild(panel);
		R.addClass(slide.el, 'iview-video');
		R.set(slide.el, 'tabindex', '0');

		const isFrame = media.tagName === 'IFRAME';
		const src = isFrame ? attr(media, 'src', 'data-src') : null;
		if (isFrame) {
			R.save(media, 'src');
			R.save(media, 'allow');
			// Don't load the player until the panel is opened.
			media.removeAttribute('src');
			if (!media.hasAttribute('allow')) media.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
		}
		slide.video = { panel, media, placeholder, isFrame, src, open: false };
	}

	_bindEvents() {
		const root = this.root;
		const o = this.options;
		const on = (target, type, fn, capture) => this._listen(target, type, fn, capture);

		on(root, 'click', (e) => this._onClick(e), true);
		on(root, 'keydown', (e) => {
			if ((e.key !== 'Enter' && e.key !== ' ') || e.target === root || !e.target.closest) return;
			const btn = e.target.closest('[role="button"]');
			if (btn && root.contains(btn)) {
				e.preventDefault();
				btn.click();
				return;
			}
			const slide = this._slides.find((s) => s.el === e.target);
			if (slide && slide.video) {
				e.preventDefault();
				this._openVideo(slide);
			}
		});

		on(root, 'pointerenter', (e) => {
			if (e.pointerType === 'touch') return;
			root.classList.add('iview-hover');
			if (o.pauseOnHover) {
				this._state.hover = true;
				this._syncClock();
			}
		});
		on(root, 'pointerleave', () => {
			root.classList.remove('iview-hover');
			if (this._state.hover) {
				this._state.hover = false;
				this._syncClock();
			}
		});

		if (o.keyboardNav) on(document, 'keydown', (e) => this._onKey(e));

		if (o.touchNav) {
			on(root, 'pointerdown', (e) => this._onPointerDown(e));
			on(root, 'pointerup', (e) => this._onPointerUp(e));
			on(root, 'pointercancel', () => {
				this._swipe = null;
			});
			on(root, 'dragstart', (e) => {
				if (e.target && e.target.closest && e.target.closest('.iviewSlider')) e.preventDefault();
			});
		}

		if (o.pauseOnHidden && typeof document.hidden === 'boolean') {
			on(document, 'visibilitychange', () => {
				this._state.hidden = document.hidden;
				this._syncClock();
			});
			this._state.hidden = document.hidden;
		}

		if (typeof ResizeObserver === 'function') {
			this._ro = new ResizeObserver(() => this._layout());
			this._ro.observe(root);
		} else if (typeof window !== 'undefined') {
			on(window, 'resize', () => this._layout());
		}
	}

	async _preload() {
		const o = this.options;
		const first = this._slides[this.index];
		const sources = o.preload === 'all'
			? this._slides.map((s) => s.image).filter(Boolean)
			: [first.image].filter(Boolean);
		let done = 0;
		const results = await Promise.all(sources.map((src) =>
			IView.loadImage(src).then((img) => {
				done++;
				if (this._preloaderBar) this._preloaderBar.style.width = (done / sources.length) * 100 + '%';
				return img;
			})));
		if (this._destroyed) return;
		const firstImage = results.find((r) => r && r.src === first.image) || null;
		this._start(firstImage);
	}

	_start(firstImage) {
		const o = this.options;
		const root = this.root;

		// Fill in a missing design size from the first image.
		if (!this.width || !this.height) {
			const iw = firstImage && firstImage.ok ? firstImage.width : 0;
			const ih = firstImage && firstImage.ok ? firstImage.height : 0;
			if (!this.width && !this.height) {
				this.width = iw || 900;
				this.height = ih || 500;
			} else if (!this.height) {
				this.height = iw ? Math.round((this.width * ih) / iw) : Math.round(this.width * 0.5556);
			} else {
				this.width = ih ? Math.round((this.height * iw) / ih) : Math.round(this.height * 1.8);
			}
		}
		this._layout();

		if (this._preloader) {
			this._preloader.remove();
			this._preloader = this._preloaderBar = null;
		}
		root.classList.remove('iview-loading');
		this._restore.addClass(root, 'iview-ready');

		const multi = this.total > 1;
		const type = multi ? timerType(o.timer) : null;
		if (type) {
			this.timer = new Timer(root, o, type, this.rtl);
			this.timer.el.setAttribute('data-action', 'toggle');
		}
		if (multi && o.directionNav) this._buildDirectionNav();
		if (multi && o.controlNav) this._buildControlNav();

		const slide = this._slides[this.index];
		this._showSlide(slide, firstImage);
		this._duration = this._pauseTimeOf(slide);
		this._updateControls();
		this._updatePlayState();

		this._state.busy = false;
		this._emit('load', this._detail(this.index, this.index));
		if (this.index === this.total - 1) this._emit('lastSlide', this._detail(this.index, this.index));
		this._playCaptions(slide);
		if (slide.video && slide.autoplay) this._openVideo(slide);
		this._syncClock();
		this._preloadRest();
	}

	/** Warm the cache for the remaining images, one at a time, in slide order. */
	async _preloadRest() {
		for (let k = 1; k < this.total; k++) {
			if (this._destroyed) return;
			const slide = this._slides[(this.index + k) % this.total];
			if (slide.image) await IView.loadImage(slide.image);
		}
	}

	_buildDirectionNav() {
		const o = this.options;
		const nav = createEl('div', 'iview-directionNav');
		// In RTL the physical classes are swapped, so LTR skins (left arrow on
		// the left) still look right: "previous" sits on the right.
		const prev = createEl('a', this.rtl ? 'iview-nextNav' : 'iview-prevNav', {
			role: 'button',
			tabindex: '0',
			title: o.previousLabel,
			'aria-label': o.previousLabel,
			'data-action': 'prev',
		}, [o.previousLabel]);
		const next = createEl('a', this.rtl ? 'iview-prevNav' : 'iview-nextNav', {
			role: 'button',
			tabindex: '0',
			title: o.nextLabel,
			'aria-label': o.nextLabel,
			'data-action': 'next',
		}, [o.nextLabel]);
		nav.append(prev, next);
		this.root.appendChild(nav);
		this._directionNav = nav;
	}

	_buildControlNav() {
		const o = this.options;
		const rtl = this.rtl;
		const nav = createEl('div', 'iview-controlNav');
		const items = createEl('div', 'iview-items');
		const list = createEl('ul');
		const withButtons = !o.directionNav && o.controlNavNextPrev;
		const label = (i) => o.slideLabel.replace('{n}', String(i + 1)).replace('{total}', String(this.total));

		this._controls = this._slides.map((slide, i) => {
			const thumb = slide.thumbnail || slide.image;
			const a = createEl('a', 'iview-control', {
				rel: String(i),
				role: 'button',
				tabindex: '0',
				'aria-label': label(i),
				'data-action': 'goto',
				'data-index': String(i),
			});
			if (o.controlNavThumbs && thumb) {
				a.appendChild(createEl('img', '', { src: thumb, alt: '', loading: 'lazy', draggable: 'false' }));
			} else {
				a.textContent = String(i + 1);
			}
			const li = createEl('li', '', null, [a]);
			list.appendChild(li);
			return a;
		});

		// RTL: lay the bar out left-to-right but in reverse order, so float
		// based skins put slide 1 on the right.
		if (rtl) {
			nav.setAttribute('dir', 'ltr');
			Array.from(list.children).reverse().forEach((li) => list.appendChild(li));
		}
		items.appendChild(list);

		const prev = withButtons
			? createEl('a', rtl ? 'iview-controlNextNav' : 'iview-controlPrevNav', {
				role: 'button', tabindex: '0', title: o.previousLabel, 'aria-label': o.previousLabel, 'data-action': 'prev',
			}, [o.previousLabel])
			: null;
		const next = withButtons
			? createEl('a', rtl ? 'iview-controlPrevNav' : 'iview-controlNextNav', {
				role: 'button', tabindex: '0', title: o.nextLabel, 'aria-label': o.nextLabel, 'data-action': 'next',
			}, [o.nextLabel])
			: null;
		if (rtl) nav.append(...[next, items, prev].filter(Boolean));
		else nav.append(...[prev, items, next].filter(Boolean));

		this.root.appendChild(nav);
		this._controlNav = nav;
		this._navPrev = prev;
		this._navNext = next;

		if (!o.controlNavThumbs && o.controlNavTooltip) this._buildTooltip(items);
	}

	_buildTooltip(items) {
		const tooltip = createEl('div', 'iview-tooltip', { 'aria-hidden': 'true', dir: 'ltr' });
		const holder = createEl('div', 'holder');
		const container = createEl('div', 'container');
		for (const slide of this._slides) {
			const box = createEl('div', '', { rel: String(slide.index) });
			const src = slide.thumbnail || slide.image;
			if (src) box.appendChild(createEl('img', '', { src, alt: '', loading: 'lazy', draggable: 'false' }));
			container.appendChild(box);
		}
		holder.appendChild(container);
		tooltip.appendChild(holder);
		css(tooltip, { display: 'none', opacity: 0 });
		this.root.appendChild(tooltip);
		this._tooltip = { el: tooltip, holder, container, visible: false, hideTimer: null };

		const show = (e) => {
			const a = e.target.closest && e.target.closest('a.iview-control');
			if (a) this._showTooltip(a);
		};
		const hide = (e) => {
			const a = e.target.closest && e.target.closest('a.iview-control');
			if (a) this._hideTooltip();
		};
		this._listen(items, 'pointerover', show);
		this._listen(items, 'pointerout', hide);
		this._listen(items, 'focusin', show);
		this._listen(items, 'focusout', hide);
	}

	_showTooltip(a) {
		const t = this._tooltip;
		const o = this.options;
		clearTimeout(t.hideTimer);
		const i = toNumber(a.getAttribute('data-index'), 0);
		const wasVisible = t.visible;
		t.visible = true;
		t.el.style.display = 'block';
		const rr = this.root.getBoundingClientRect();
		const ar = a.getBoundingClientRect();
		const x = ar.left - rr.left - t.el.offsetWidth / 2 + o.tooltipX;
		const y = ar.top - rr.top - t.el.offsetHeight + o.tooltipY;
		const duration = this.reduced ? 0 : 300;
		if (wasVisible) {
			animate(t.el, null, { left: x, top: y, opacity: 1 }, { duration, easing: 'swing', owner: this._uiOwner });
		} else {
			css(t.el, { left: x, top: y });
			animate(t.el, null, { opacity: 1 }, { duration, easing: 'swing', owner: this._uiOwner });
		}
		const item = t.container.children[i];
		const left = item ? item.offsetLeft - t.container.offsetLeft : 0;
		if (typeof t.holder.scrollTo === 'function') {
			t.holder.scrollTo({ left, behavior: wasVisible && !this.reduced ? 'smooth' : 'auto' });
		} else {
			t.holder.scrollLeft = left;
		}
	}

	_hideTooltip() {
		const t = this._tooltip;
		clearTimeout(t.hideTimer);
		t.hideTimer = this._later(() => {
			t.visible = false;
			animate(t.el, null, { opacity: 0 }, { duration: this.reduced ? 0 : 300, easing: 'swing', owner: this._uiOwner })
				.then((finished) => {
					if (finished && !t.visible) t.el.style.display = 'none';
				});
		}, 200);
	}

	// ----------------------------------------------------------------- layout

	/** Size the stage and, when responsive, scale it to the container width. */
	_layout() {
		if (this._destroyed || !this.width || !this.height) return;
		const root = this.root;
		const W = this.width;
		const H = this.height;
		css(this.stage, { width: W, height: H });
		for (const s of this._slides) css(s.el, { width: W, height: H });

		if (!this.options.responsive) {
			this.scale = 1;
			return;
		}
		this.stage.style.transformOrigin = this.rtl ? '100% 0' : '0 0';
		const cs = getComputedStyle(root);
		const avail = root.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
		if (avail <= 0) return; // hidden: keep the last layout until it is shown
		if (Math.abs(avail - this._lastAvail) < 0.5) return;
		this._lastAvail = avail;

		const scale = avail / W;
		this.scale = scale;
		const scaled = Math.abs(scale - 1) > 0.0001;
		// Negative (or positive) margins make the stage take up exactly its
		// scaled size in the layout, so the root keeps its natural height and
		// anything placed after the stage (e.g. a thumbnail bar) follows it.
		css(this.stage, {
			transform: scaled ? 'scale(' + scale + ')' : '',
			marginBottom: scaled ? H * scale - H : '',
			marginInlineEnd: scaled ? W * scale - W : '',
		});
		root.style.height = 'auto';
	}

	// ------------------------------------------------------------- navigation

	/** Go to the next slide. Resolves `false` if the slider is busy. */
	next() {
		return this._navigate(this.index + 1, 'next');
	}

	/** Go to the previous slide. */
	prev() {
		return this._navigate(this.index - 1, 'prev');
	}

	/** v2 name for prev(). */
	previous() {
		return this.prev();
	}

	/**
	 * Go to a slide by its zero-based index.
	 * @param {number} index
	 */
	goTo(index) {
		const i = Math.floor(toNumber(index, NaN));
		if (!Number.isFinite(i) || i < 0 || i >= this.total || i === this.index) return Promise.resolve(false);
		return this._navigate(i, 'goto');
	}

	_navigate(target, reason) {
		if (this._destroyed || this._state.busy || this.total < 2) return Promise.resolve(false);
		const loop = this.options.loop;
		let to = target;
		let wrapped = false;
		if (to >= this.total) {
			if (!loop) return Promise.resolve(false);
			to = 0;
			wrapped = true;
		} else if (to < 0) {
			if (!loop) return Promise.resolve(false);
			to = this.total - 1;
		}
		if (wrapped) this._emit('end', this._detail(this.index, this.index));
		return this._change(to);
	}

	async _change(to) {
		const o = this.options;
		const from = this.index;
		const fromSlide = this._slides[from];
		const toSlide = this._slides[to];

		this._state.busy = true;
		this._syncClock();
		this._closeVideo(fromSlide, true);
		if (this.timer) this.timer.setVisible(false);
		this._emit('beforeChange', this._detail(to, from));

		this.index = to;
		this._updateControls();

		const image = toSlide.image ? await IView.loadImage(toSlide.image) : null;
		if (this._destroyed) return false;

		let effect = toSlide.transition ? pick(splitList(toSlide.transition)) : null;
		if (!effect) {
			const list = splitList(o.fx);
			effect = list.length > 1 ? pick(list) : list[0] || 'random';
		}
		if (effect === 'random') effect = pick(TRANSITIONS);
		if (this.reduced) effect = 'fade';
		const easing = toSlide.easing || o.easing;
		const speed = this.reduced ? Math.min(o.animationSpeed, 150) : o.animationSpeed;

		if (image && image.ok) {
			if (toSlide.imgEl) toSlide.imgEl.src = toSlide.image;
			await runTransition(normalizeEffect(effect, this.rtl), {
				layer: this.stage,
				width: this.width,
				height: this.height,
				src: toSlide.image,
				geometry: imageGeometry(image, this.width, this.height, o.imageFit),
				strips: o.strips,
				blockCols: o.blockCols,
				blockRows: o.blockRows,
				speed,
				easing,
				rtl: this.rtl,
				owner: this._fxOwner,
			});
		} else {
			// No image (or it failed to load): fade the slide itself in.
			this._resetCaptions(toSlide);
			css(toSlide.el, { display: 'block', zIndex: 3 });
			await fadeElementIn(toSlide.el, speed, easing, this._fxOwner);
		}
		if (this._destroyed) return false;

		for (const piece of this.stage.querySelectorAll(':scope > .iview-strip, :scope > .iview-block')) piece.remove();
		this._hideSlide(fromSlide);
		this._showSlide(toSlide, image);
		this._elapsed = 0;
		this._duration = this._pauseTimeOf(toSlide);
		if (this.timer) {
			this.timer.set(0);
			this.timer.setVisible(true);
		}
		this._state.busy = false;

		this._emit('afterChange', this._detail(to, from));
		if (to === this.total - 1) this._emit('lastSlide', this._detail(to, from));
		this._playCaptions(toSlide);
		if (toSlide.video && toSlide.autoplay) this._openVideo(toSlide);
		this._syncClock();
		return true;
	}

	_showSlide(slide, image) {
		if (slide.imgEl && slide.image && (!image || image.ok) && slide.imgEl.getAttribute('src') !== slide.image) {
			slide.imgEl.src = slide.image;
		}
		css(slide.el, { display: 'block', zIndex: '', opacity: '' });
		slide.el.classList.add('iview-active');
		slide.el.removeAttribute('aria-hidden');
	}

	_hideSlide(slide) {
		this._resetCaptions(slide);
		css(slide.el, { display: 'none', zIndex: '', opacity: '' });
		slide.el.classList.remove('iview-active');
	}

	_pauseTimeOf(slide) {
		return Math.max(1, slide.pauseTime || this.options.pauseTime);
	}

	_updateControls() {
		if (this._controls) {
			this._controls.forEach((a, i) => {
				const active = i === this.index;
				a.classList.toggle('active', active);
				if (active) a.setAttribute('aria-current', 'true');
				else a.removeAttribute('aria-current');
			});
		}
		if (!this.options.loop) {
			const atStart = this.index === 0;
			const atEnd = this.index === this.total - 1;
			for (const el of this.root.querySelectorAll('[data-action="prev"]')) {
				el.classList.toggle('iview-disabled', atStart);
				el.setAttribute('aria-disabled', String(atStart));
			}
			for (const el of this.root.querySelectorAll('[data-action="next"]')) {
				el.classList.toggle('iview-disabled', atEnd);
				el.setAttribute('aria-disabled', String(atEnd));
			}
		}
	}

	// --------------------------------------------------------------- captions

	_resetCaptions(slide) {
		stopTweens(this._captionOwner);
		for (const cap of slide.captions) {
			cap.el.style.cssText = cap.cssText;
			cap.el.style.opacity = '0';
			cap.contain.style.cssText = '';
		}
	}

	/** Animate the slide's captions in, one after another (#18: every time). */
	_playCaptions(slide) {
		const o = this.options;
		const W = this.width;
		const H = this.height;
		let delay = 0;
		stopTweens(this._captionOwner);

		for (const cap of slide.captions) {
			const el = cap.el;
			const contain = cap.contain;
			el.style.cssText = cap.cssText;
			el.style.opacity = '0';
			contain.style.cssText = '';
			if (cap.width !== null) el.style.width = cap.width + 'px';
			if (cap.height !== null) el.style.height = cap.height + 'px';

			const cs = getComputedStyle(el);
			const w = cap.width !== null ? cap.width : parseFloat(cs.width) || el.offsetWidth;
			const h = cap.height !== null ? cap.height : parseFloat(cs.height) || el.offsetHeight;
			const ow = el.offsetWidth || w;
			const oh = el.offsetHeight || h;
			let x = captionPosition(cap.x, W, ow);
			const y = captionPosition(cap.y, H, oh);
			if (this.rtl) x = W - x - ow;

			let fx = CAPTION_EFFECTS[cap.fx.replace(/[\s_-]/g, '')] || 'fade';
			if (this.rtl && CAPTION_RTL_MIRROR[fx]) fx = CAPTION_RTL_MIRROR[fx];
			if (this.reduced) fx = 'fade';

			const start = { opacity: 0, top: y, left: x, width: w, height: h };
			const inner = { opacity: 0, top: 0, left: 0 };
			switch (fx) {
				case 'wipedown':
					start.top = y - h;
					inner.top = h * 4;
					break;
				case 'wipeup':
					start.top = y + h;
					inner.top = -h * 2;
					break;
				case 'wiperight':
					start.left = x - w;
					inner.left = w * 3;
					break;
				case 'wipeleft':
					start.left = x + w;
					inner.left = -w;
					break;
				case 'expanddown':
					start.height = 0;
					inner.top = h * 4;
					break;
				case 'expandup':
					start.top = y + h;
					start.height = 0;
					inner.top = -h * 2;
					break;
				case 'expandright':
					start.width = 0;
					inner.left = w * 3;
					break;
				case 'expandleft':
					start.left = x + w;
					start.width = 0;
					inner.left = -w;
					break;
				default:
					break;
			}

			css(contain, { position: 'relative', width: w, height: h });
			const speed = this.reduced ? Math.min(cap.speed ?? o.captionSpeed, 200) : cap.speed ?? o.captionSpeed;
			const easing = cap.easing || o.captionEasing;
			const opacity = o.captionOpacity;
			animate(el, start, { opacity, top: y, left: x, width: w, height: h }, {
				duration: speed, easing, delay, owner: this._captionOwner,
			});
			animate(contain, inner, { opacity, top: 0, left: 0 }, {
				duration: speed, easing, delay: delay + 100, owner: this._captionOwner,
			});
			delay += this.reduced ? 0 : 250;
		}
	}

	// ------------------------------------------------------------------ video

	_openVideo(slide) {
		const v = slide.video;
		if (!v || v.open || this._state.busy) return;
		v.open = true;
		this._state.video = true;
		this._syncClock();
		const o = this.options;
		if (v.isFrame && v.src) {
			v.media.setAttribute('src', o.videoAutoplay ? withAutoplay(v.src) : v.src);
		} else if (typeof v.media.play === 'function' && o.videoAutoplay) {
			const p = v.media.play();
			if (p && typeof p.catch === 'function') p.catch(() => {});
		}
		css(v.panel, { display: 'block' });
		animate(v.panel, { top: -this.height }, { top: 0 }, {
			duration: this.reduced ? 0 : 1000, easing: 'easeOutBounce', owner: v,
		});
		this._emit('videoOpen', this._detail(slide.index, slide.index));
	}

	/** Close the video panel and stop playback (#6). */
	_closeVideo(slide, immediate = false) {
		const v = slide && slide.video;
		if (!v || !v.open) return;
		v.open = false;
		if (v.isFrame) v.media.removeAttribute('src');
		else if (typeof v.media.pause === 'function') v.media.pause();
		const done = () => {
			css(v.panel, { display: 'none' });
			if (this._state.video && !this._slides.some((s) => s.video && s.video.open)) {
				this._state.video = false;
				this._syncClock();
			}
		};
		stopTweens(v);
		if (immediate || this.reduced) {
			css(v.panel, { top: -this.height });
			done();
		} else {
			animate(v.panel, null, { top: -this.height }, { duration: 1000, easing: 'easeOutBounce', owner: v }).then(done);
		}
		this._emit('videoClose', this._detail(slide.index, slide.index));
	}

	// ------------------------------------------------------------------ input

	_onClick(e) {
		if (this._suppressClick) {
			this._suppressClick = false;
			e.preventDefault();
			e.stopPropagation();
			return;
		}
		const target = /** @type {Element} */ (e.target);
		if (!target || !target.closest) return;
		const actionEl = target.closest('[data-action]');
		if (actionEl && this.root.contains(actionEl)) {
			const action = actionEl.getAttribute('data-action');
			e.preventDefault();
			if (actionEl.getAttribute('aria-disabled') === 'true') return;
			if (action === 'prev') this.prev();
			else if (action === 'next') this.next();
			else if (action === 'goto') this.goTo(toNumber(actionEl.getAttribute('data-index'), -1));
			else if (action === 'toggle') this.toggle();
			else if (action === 'close-video') this._closeVideo(this._slides[this.index]);
			return;
		}
		const slide = this._slides && this._slides[this.index];
		if (slide && slide.video && !slide.video.open && slide.el.contains(target) &&
			!target.closest('.iview-caption') && !target.closest('.iview-video-show')) {
			this._openVideo(slide);
		}
	}

	_onKey(e) {
		if (this._destroyed || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
		const key = e.key;
		if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Left' && key !== 'Right') return;
		const t = /** @type {HTMLElement} */ (e.target);
		if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''))) return;
		// If focus is inside a slider, only that slider reacts.
		const active = document.activeElement;
		let focused = null;
		for (let n = active; n && n !== document.body; n = n.parentElement) {
			if (instances.has(/** @type {HTMLElement} */ (n))) {
				focused = n;
				break;
			}
		}
		if (focused && focused !== this.root) return;
		if (focused) e.preventDefault();
		const right = key === 'ArrowRight' || key === 'Right';
		const forward = this.rtl ? !right : right;
		if (forward) this.next();
		else this.prev();
	}

	_onPointerDown(e) {
		if (e.pointerType === 'mouse' && e.button !== 0) return;
		const t = /** @type {Element} */ (e.target);
		if (t.closest && t.closest('.iview-directionNav, .iview-controlNav, .iview-timer, .iview-video-show, .iview-tooltip')) return;
		this._swipe = { x: e.clientX, y: e.clientY, t: now() };
	}

	_onPointerUp(e) {
		const s = this._swipe;
		this._swipe = null;
		if (!s) return;
		const dx = e.clientX - s.x;
		const dy = e.clientY - s.y;
		if (now() - s.t < 1000 && Math.abs(dx) > 30 && Math.abs(dy) < 75) {
			// Swallow the click that follows the swipe (e.g. on a slide link).
			this._suppressClick = true;
			this._later(() => {
				this._suppressClick = false;
			}, 0);
			const forward = this.rtl ? dx > 0 : dx < 0;
			if (forward) this.next();
			else this.prev();
		}
	}

	// ------------------------------------------------------------------ clock

	/** Start or stop the countdown depending on the current state. */
	_syncClock() {
		const s = this._state;
		const run = !this._destroyed && this.total > 1 && !s.busy && !s.paused && !s.hover && !s.hidden && !s.video;
		if (run && this._frame === null) {
			this._lastTick = now();
			this._frame = raf(this._tick);
		} else if (!run && this._frame !== null) {
			caf(this._frame);
			this._frame = null;
		}
		this.stage.setAttribute('aria-live', s.paused ? 'polite' : 'off');
	}

	_tick = () => {
		this._frame = null;
		const t = now();
		this._elapsed += t - this._lastTick;
		this._lastTick = t;
		const p = this._elapsed / this._duration;
		if (this.timer) this.timer.set(p);
		if (p >= 1) {
			this._advance();
			return;
		}
		this._frame = raf(this._tick);
	};

	_advance() {
		if (!this.options.loop && this.index === this.total - 1) {
			this._state.paused = true;
			this._updatePlayState();
			this._syncClock();
			this._emit('end', this._detail(this.index, this.index));
			return;
		}
		this.next();
	}

	// ----------------------------------------------------------- public state

	/** Start or resume automatic advancing. */
	play() {
		if (this._destroyed || !this._state.paused) return this;
		this._state.paused = false;
		if (this._elapsed >= this._duration) this._elapsed = 0;
		this._updatePlayState();
		this._syncClock();
		this._emit('play', this._detail(this.index, this.index));
		return this;
	}

	/** Pause automatic advancing. The timer keeps its progress. */
	pause() {
		if (this._destroyed || this._state.paused) return this;
		this._state.paused = true;
		this._updatePlayState();
		this._syncClock();
		this._emit('pause', this._detail(this.index, this.index));
		return this;
	}

	/** v2 name for pause(). */
	stop() {
		return this.pause();
	}

	toggle() {
		return this._state.paused ? this.play() : this.pause();
	}

	/** Re-measure the container and re-apply the responsive scale. */
	refresh() {
		this._lastAvail = -1;
		this._layout();
		if (this.timer) this.timer.setPosition();
		return this;
	}

	get current() {
		return this.index;
	}

	get paused() {
		return this._state.paused;
	}

	get isAnimating() {
		return this._state.busy;
	}

	/** The slide elements, in order. */
	get slides() {
		return this._slides ? this._slides.map((s) => s.el) : [];
	}

	_updatePlayState() {
		if (this.timer) {
			this.timer.setPaused(this._state.paused, { play: this.options.playLabel, pause: this.options.pauseLabel });
		}
		this.root.classList.toggle('iview-paused', this._state.paused);
	}

	// ----------------------------------------------------------------- events

	/**
	 * Listen to an event: load, beforeChange, afterChange, lastSlide, end,
	 * play, pause, videoOpen, videoClose, destroy.
	 */
	on(name, handler) {
		(this._handlers[name] || (this._handlers[name] = new Set())).add(handler);
		return this;
	}

	off(name, handler) {
		if (!name) this._handlers = {};
		else if (!handler) delete this._handlers[name];
		else if (this._handlers[name]) this._handlers[name].delete(handler);
		return this;
	}

	_detail(index, previous) {
		return {
			index,
			previous,
			total: this.total,
			slide: this._slides && this._slides[index] ? this._slides[index].el : null,
			instance: this,
		};
	}

	_emit(name, detail) {
		const callback = CALLBACKS[name] && this.options[CALLBACKS[name]];
		const call = (fn) => {
			try {
				fn.call(this, detail);
			} catch (err) {
				if (typeof console !== 'undefined') console.error('iView:', err);
			}
		};
		if (typeof callback === 'function') call(callback);
		if (this._handlers[name]) for (const fn of Array.from(this._handlers[name])) call(fn);
		if (typeof CustomEvent === 'function') {
			this.root.dispatchEvent(new CustomEvent('iview:' + name.toLowerCase(), { detail, bubbles: true }));
		}
	}

	/** addEventListener that destroy() undoes. */
	_listen(target, type, fn, capture = false) {
		target.addEventListener(type, fn, capture);
		this._cleanups.push(() => target.removeEventListener(type, fn, capture));
	}

	_later(fn, ms) {
		const id = setTimeout(() => {
			this._timeouts.delete(id);
			if (!this._destroyed) fn();
		}, ms);
		this._timeouts.add(id);
		return id;
	}

	// ---------------------------------------------------------------- destroy

	/** Remove everything iView added and restore the original markup. */
	destroy() {
		if (this._destroyed) return;
		this._emit('destroy', this._detail(this.index, this.index));
		this._destroyed = true;

		if (this._frame !== null) caf(this._frame);
		this._frame = null;
		stopTweens(this._fxOwner);
		stopTweens(this._captionOwner);
		stopTweens(this._uiOwner);
		for (const id of this._timeouts) clearTimeout(id);
		this._timeouts.clear();
		if (this._tooltip) clearTimeout(this._tooltip.hideTimer);
		for (const fn of this._cleanups) fn();
		this._cleanups = [];
		if (this._ro) this._ro.disconnect();

		for (const slide of this._slides || []) {
			const v = slide.video;
			if (v) {
				stopTweens(v);
				if (v.media.pause && !v.isFrame) v.media.pause();
				v.placeholder.parentNode.insertBefore(v.media, v.placeholder);
				v.placeholder.remove();
				v.panel.remove();
			}
			if (slide.imgEl) slide.imgEl.remove();
			if (slide.linkEl) slide.linkEl.remove();
			for (const cap of slide.captions) {
				while (cap.contain.firstChild) cap.el.insertBefore(cap.contain.firstChild, cap.contain);
				cap.contain.remove();
			}
			slide.el.classList.remove('iview-active');
		}

		for (const el of [this._preloader, this._directionNav, this._controlNav, this._tooltip && this._tooltip.el]) {
			if (el) el.remove();
		}
		if (this.timer) this.timer.destroy();
		if (this.stage) {
			for (const piece of this.stage.querySelectorAll('.iview-strip, .iview-block')) piece.remove();
			while (this.stage.firstChild) this.root.insertBefore(this.stage.firstChild, this.stage);
			this.stage.remove();
		}
		this._restore.restore();
		this.root.classList.remove('iview-hover', 'iview-paused');
		instances.delete(this.root);
		this._handlers = {};
	}

	// ----------------------------------------------------------------- static

	/** Get the instance attached to an element, if any. */
	static getInstance(target) {
		const el = resolveElement(target);
		return (el && instances.get(el)) || null;
	}

	/**
	 * Create sliders for every element matching a selector (or in a list).
	 * @returns {IView[]}
	 */
	static init(targets, options) {
		const els = typeof targets === 'string'
			? Array.from(document.querySelectorAll(targets))
			: targets && typeof targets.length === 'number' && !targets.nodeType
				? Array.from(targets)
				: [targets];
		return els.filter(Boolean).map((el) => new IView(el, options));
	}
}

/** Add `autoplay=1` to an embed URL (YouTube, Vimeo and most players). */
function withAutoplay(src) {
	try {
		const url = new URL(src, typeof location !== 'undefined' ? location.href : undefined);
		if (!url.searchParams.has('autoplay')) url.searchParams.set('autoplay', '1');
		return url.toString();
	} catch (e) {
		return src + (src.indexOf('?') === -1 ? '?' : '&') + 'autoplay=1';
	}
}

IView.version = VERSION;
IView.defaults = defaults;
IView.easing = easings;
IView.transitions = TRANSITIONS.slice();
IView.loadImage = loadImage;
IView.resolveEasing = resolveEasing;

export default IView;
