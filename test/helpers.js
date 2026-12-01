import { vi } from 'vitest';
import IView from '../src/iview.js';

export const FAKE = ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'];

const realLoadImage = IView.loadImage;
let mounted = [];

/** Fake timers, and an image loader that never touches the network. */
export function setup() {
	vi.useFakeTimers({ toFake: FAKE });
	IView.loadImage = vi.fn(async (src) => ({
		src,
		ok: !/broken/.test(src),
		width: 900,
		height: 500,
	}));
}

export function teardown() {
	for (const inst of mounted) inst.destroy();
	mounted = [];
	vi.runOnlyPendingTimers();
	vi.useRealTimers();
	IView.loadImage = realLoadImage;
	document.body.innerHTML = '';
	document.documentElement.removeAttribute('dir');
}

/** Slides markup: `n` slides with an image and one caption each. */
export function slidesHTML(n, { id = 's', legacy = true, attrs = '' } = {}) {
	const slides = Array.from({ length: n }, (_, i) => {
		const img = legacy ? `data-iview:image="img${i}.jpg"` : `data-iview-image="img${i}.jpg"`;
		return `<div ${img}><div class="iview-caption" data-x="10" data-y="20" data-width="200" data-height="40" data-transition="wipeRight">Caption ${i}</div></div>`;
	}).join('');
	return `<div id="${id}" ${attrs}>${slides}</div>`;
}

/** Create a slider and wait until it has loaded. */
export async function mount(html, options = {}, selector = '#s') {
	if (html !== null) document.body.innerHTML = html;
	const inst = new IView(selector, { width: 900, height: 500, ...options });
	mounted.push(inst);
	await vi.advanceTimersByTimeAsync(0);
	return inst;
}

export function track(inst) {
	mounted.push(inst);
	return inst;
}

/** Let transitions, captions and timers run for `ms` of fake time. */
export async function wait(ms = 3000) {
	await vi.advanceTimersByTimeAsync(ms);
}

export function visibleSlides(inst) {
	return inst.slides.filter((el) => el.style.display === 'block');
}

export function pointer(el, type, x, y, extra = {}) {
	const Ctor = typeof PointerEvent === 'function' ? PointerEvent : MouseEvent;
	const ev = new Ctor(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, pointerType: 'touch', ...extra });
	if (!('pointerType' in ev) || ev.pointerType === undefined || ev.pointerType === '') {
		Object.defineProperty(ev, 'pointerType', { value: extra.pointerType || 'touch' });
	}
	el.dispatchEvent(ev);
}

export function key(name, target = document.body) {
	target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}
