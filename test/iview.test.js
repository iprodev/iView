import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import IView from '../src/iview.js';
import { key, mount, pointer, setup, slidesHTML, teardown, track, visibleSlides, wait } from './helpers.js';

beforeEach(setup);
afterEach(teardown);

describe('setup', () => {
	it('builds the stage and shows the start slide', async () => {
		const inst = await mount(slidesHTML(3));
		const root = document.getElementById('s');
		expect(root.classList.contains('iview')).toBe(true);
		expect(root.classList.contains('iview-ready')).toBe(true);
		expect(root.querySelector(':scope > .iviewSlider')).toBe(inst.stage);
		expect(inst.total).toBe(3);
		expect(visibleSlides(inst)).toEqual([inst.slides[0]]);
		expect(inst.slides[0].querySelector('.iview-slide-image').getAttribute('src')).toBe('img0.jpg');
		expect(inst.stage.style.width).toBe('900px');
		expect(inst.stage.style.height).toBe('500px');
	});

	it('reads both the v3 and the legacy v2 attribute names', async () => {
		const inst = await mount(slidesHTML(2, { legacy: false }));
		expect(inst.slides[0].querySelector('.iview-slide-image').getAttribute('src')).toBe('img0.jpg');
		expect(IView.loadImage).toHaveBeenCalledWith('img0.jpg');
	});

	it('wraps caption content and hides captions until they animate', async () => {
		const inst = await mount(slidesHTML(2));
		const cap = inst.slides[1].querySelector('.iview-caption');
		expect(cap.firstElementChild.className).toBe('caption-contain');
		expect(cap.textContent).toBe('Caption 1');
		expect(cap.style.opacity).toBe('0');
	});

	it('honours startSlide and clamps it', async () => {
		const a = await mount(slidesHTML(3), { startSlide: 2 });
		expect(a.index).toBe(2);
		a.destroy();
		const b = await mount(slidesHTML(3), { startSlide: 10 });
		expect(b.index).toBe(2);
	});

	it('fires onAfterLoad once with the instance as `this`', async () => {
		const onAfterLoad = vi.fn(function () {
			return this;
		});
		const inst = await mount(slidesHTML(2), { onAfterLoad });
		expect(onAfterLoad).toHaveBeenCalledTimes(1);
		expect(onAfterLoad.mock.results[0].value).toBe(inst);
		expect(onAfterLoad.mock.calls[0][0]).toMatchObject({ index: 0, total: 2 });
	});

	it('uses the first image size when no size is known', async () => {
		document.body.innerHTML = slidesHTML(2);
		const inst = track(new IView('#s'));
		await wait(0);
		expect(inst.width).toBe(900);
		expect(inst.height).toBe(500);
	});

	it('replaces an existing instance on the same element', async () => {
		const a = await mount(slidesHTML(2));
		const b = track(new IView('#s', { width: 900, height: 500 }));
		await wait(0);
		expect(IView.getInstance('#s')).toBe(b);
		expect(await a.next()).toBe(false); // destroyed instances stay inert
		expect(document.querySelectorAll('#s > .iviewSlider').length).toBe(1);
	});

	it('warns and does nothing without slides', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		document.body.innerHTML = '<div id="s"></div>';
		const inst = new IView('#s');
		expect(warn).toHaveBeenCalled();
		expect(document.getElementById('s').innerHTML).toBe('');
		expect(await inst.next()).toBe(false);
	});

	it('throws a clear error for a missing element', () => {
		expect(() => new IView('#nope')).toThrow(/element not found/);
	});
});

describe('navigation', () => {
	it('next() runs a transition and swaps slides', async () => {
		const onBeforeChange = vi.fn();
		const onAfterChange = vi.fn();
		const inst = await mount(slidesHTML(3), { fx: 'block-random', onBeforeChange, onAfterChange });
		const done = inst.next();
		expect(inst.isAnimating).toBe(true);
		await wait(10);
		expect(inst.stage.querySelectorAll('.iview-block').length).toBe(50);
		await wait(3000);
		expect(await done).toBe(true);
		expect(inst.index).toBe(1);
		expect(visibleSlides(inst)).toEqual([inst.slides[1]]);
		expect(inst.stage.querySelectorAll('.iview-block, .iview-strip').length).toBe(0);
		expect(onBeforeChange).toHaveBeenCalledWith(expect.objectContaining({ index: 1, previous: 0 }));
		expect(onAfterChange).toHaveBeenCalledWith(expect.objectContaining({ index: 1, previous: 0 }));
	});

	it('ignores navigation while a transition runs', async () => {
		const inst = await mount(slidesHTML(3), { fx: 'fade' });
		inst.next();
		expect(await inst.next()).toBe(false);
		await wait();
		expect(inst.index).toBe(1);
	});

	it('wraps around and fires onSlideShowEnd (#19)', async () => {
		const onSlideShowEnd = vi.fn();
		const inst = await mount(slidesHTML(2), { fx: 'fade', onSlideShowEnd });
		inst.prev();
		await wait();
		expect(inst.index).toBe(1);
		expect(onSlideShowEnd).not.toHaveBeenCalled();
		inst.next();
		await wait();
		expect(inst.index).toBe(0);
		expect(onSlideShowEnd).toHaveBeenCalledTimes(1);
	});

	it('accepts the documented onSlideshowEnd spelling (#19)', async () => {
		const onSlideshowEnd = vi.fn();
		const inst = await mount(slidesHTML(2), { fx: 'fade', onSlideshowEnd });
		inst.next();
		await wait();
		inst.next();
		await wait();
		expect(onSlideshowEnd).toHaveBeenCalledTimes(1);
	});

	it('fires onLastSlide when the last slide is shown', async () => {
		const onLastSlide = vi.fn();
		const inst = await mount(slidesHTML(3), { fx: 'fade', onLastSlide });
		inst.goTo(2);
		await wait();
		expect(onLastSlide).toHaveBeenCalledTimes(1);
		expect(onLastSlide.mock.calls[0][0].index).toBe(2);
	});

	it('goTo() rejects bad indexes', async () => {
		const inst = await mount(slidesHTML(3));
		expect(await inst.goTo(0)).toBe(false);
		expect(await inst.goTo(-1)).toBe(false);
		expect(await inst.goTo(3)).toBe(false);
		expect(await inst.goTo('x')).toBe(false);
	});

	it('dispatches DOM events', async () => {
		const inst = await mount(slidesHTML(2), { fx: 'fade' });
		const seen = [];
		inst.root.addEventListener('iview:beforechange', (e) => seen.push(['before', e.detail.index]));
		inst.root.addEventListener('iview:afterchange', (e) => seen.push(['after', e.detail.index]));
		inst.next();
		await wait();
		expect(seen).toEqual([['before', 1], ['after', 1]]);
	});

	it('supports on()/off() handlers', async () => {
		const inst = await mount(slidesHTML(2), { fx: 'fade' });
		const fn = vi.fn();
		inst.on('afterChange', fn);
		inst.next();
		await wait();
		inst.off('afterChange', fn);
		inst.next();
		await wait();
		expect(fn).toHaveBeenCalledTimes(1);
	});

	it('keeps going when a callback throws', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const inst = await mount(slidesHTML(2), {
			fx: 'fade',
			onBeforeChange() {
				throw new Error('boom');
			},
		});
		inst.next();
		await wait();
		expect(inst.index).toBe(1);
		expect(error).toHaveBeenCalled();
	});

	it('runs every built-in transition to completion', async () => {
		const inst = await mount(slidesHTML(2), { strips: 5, blockCols: 4, blockRows: 3 });
		for (const fx of IView.transitions) {
			inst.options.fx = fx;
			const before = inst.index;
			const result = inst.next();
			await wait(4000);
			expect(await result, fx).toBe(true);
			expect(inst.index).toBe(before === 0 ? 1 : 0);
			expect(inst.stage.querySelectorAll('.iview-block, .iview-strip').length).toBe(0);
		}
	});

	it('uses the per-slide transition and easing', async () => {
		document.body.innerHTML = `<div id="s">
			<div data-iview:image="a.jpg"></div>
			<div data-iview:image="b.jpg" data-iview:transition="left-curtain" data-iview:easing="easeOutBounce"></div>
		</div>`;
		const inst = await mount(null, { fx: 'fade', strips: 4 });
		inst.next();
		await wait(10);
		const strips = inst.stage.querySelectorAll('.iview-strip');
		expect(strips.length).toBe(4);
		expect(strips[0].style.height).toBe('500px');
		await wait();
	});
});

describe('timer and autoplay', () => {
	it('advances after pauseTime', async () => {
		const inst = await mount(slidesHTML(3), { fx: 'fade', pauseTime: 1000 });
		await wait(900);
		expect(inst.index).toBe(0);
		await wait(200);
		expect(inst.isAnimating).toBe(true);
		expect(inst.index).toBe(1);
		await wait(1000);
		expect(inst.isAnimating).toBe(false);
		expect(inst.index).toBe(1);
	});

	it('uses data-iview:pausetime per slide', async () => {
		document.body.innerHTML = `<div id="s">
			<div data-iview:image="a.jpg" data-iview:pausetime="300"></div>
			<div data-iview:image="b.jpg"></div>
		</div>`;
		const inst = await mount(null, { fx: 'fade', pauseTime: 10000 });
		await wait(400);
		expect(inst.isAnimating).toBe(true);
	});

	it('pause() and play() control the countdown', async () => {
		const onPause = vi.fn();
		const onPlay = vi.fn();
		const inst = await mount(slidesHTML(2), { fx: 'fade', pauseTime: 1000, onPause, onPlay });
		await wait(500);
		inst.pause();
		expect(inst.paused).toBe(true);
		expect(inst.timer.el.classList.contains('paused')).toBe(true);
		expect(inst.timer.el.getAttribute('title')).toBe('Play');
		await wait(5000);
		expect(inst.index).toBe(0);
		inst.play();
		await wait(600);
		expect(inst.isAnimating).toBe(true);
		expect(onPause).toHaveBeenCalledTimes(1);
		expect(onPlay).toHaveBeenCalledTimes(1);
	});

	it('autoAdvance: false starts paused', async () => {
		const inst = await mount(slidesHTML(2), { autoAdvance: false, pauseTime: 100 });
		await wait(1000);
		expect(inst.index).toBe(0);
		expect(inst.paused).toBe(true);
	});

	it('clicking the timer toggles play/pause', async () => {
		const inst = await mount(slidesHTML(2));
		inst.timer.el.click();
		expect(inst.paused).toBe(true);
		inst.timer.el.click();
		expect(inst.paused).toBe(false);
	});

	it('pauses while hovered with pauseOnHover', async () => {
		const inst = await mount(slidesHTML(2), { fx: 'fade', pauseTime: 500, pauseOnHover: true });
		pointer(inst.root, 'pointerenter', 0, 0, { pointerType: 'mouse', bubbles: false });
		expect(inst.root.classList.contains('iview-hover')).toBe(true);
		await wait(2000);
		expect(inst.index).toBe(0);
		pointer(inst.root, 'pointerleave', 0, 0, { pointerType: 'mouse', bubbles: false });
		await wait(600);
		expect(inst.index).toBe(1);
	});

	it.each([
		['Pie', 'path'],
		['360Bar', 'circle'],
		['Bar', '.iview-timer-bar'],
	])('builds the %s timer', async (timer, selector) => {
		const inst = await mount(slidesHTML(2), { timer, pauseTime: 1000 });
		expect(inst.timer.el.querySelector(selector)).not.toBeNull();
		await wait(500);
		if (timer === 'Pie') expect(inst.timer.el.querySelector('path').getAttribute('d')).toMatch(/^M/);
		if (timer === 'Bar') expect(parseFloat(inst.timer.el.querySelector('.iview-timer-bar').style.width)).toBeGreaterThan(30);
	});

	it.each(['none', false, ''])('timer: %j shows no timer (#4)', async (timer) => {
		const inst = await mount(slidesHTML(2), { timer });
		expect(inst.timer).toBeNull();
		expect(inst.root.querySelector('.iview-timer')).toBeNull();
	});

	it('works with a single slide (#17)', async () => {
		const inst = await mount(slidesHTML(1), { controlNav: true });
		expect(inst.timer).toBeNull();
		expect(inst.root.querySelector('.iview-directionNav, .iview-controlNav')).toBeNull();
		await wait(10000);
		expect(inst.index).toBe(0);
		expect(await inst.next()).toBe(false);
	});

	it('loop: false stops on the last slide', async () => {
		const onSlideShowEnd = vi.fn();
		const inst = await mount(slidesHTML(2), { fx: 'fade', loop: false, pauseTime: 500, onSlideShowEnd });
		await wait(3000);
		expect(inst.index).toBe(1);
		await wait(3000);
		expect(inst.index).toBe(1);
		expect(inst.paused).toBe(true);
		expect(onSlideShowEnd).toHaveBeenCalledTimes(1);
		expect(await inst.next()).toBe(false);
		expect(inst.root.querySelector('[data-action="next"]').getAttribute('aria-disabled')).toBe('true');
	});
});

describe('navigation controls', () => {
	it('direction nav buttons navigate', async () => {
		const inst = await mount(slidesHTML(3), { fx: 'fade' });
		inst.root.querySelector('.iview-nextNav').click();
		await wait();
		expect(inst.index).toBe(1);
		inst.root.querySelector('.iview-prevNav').click();
		await wait();
		expect(inst.index).toBe(0);
	});

	it('Enter activates a focused nav button', async () => {
		const inst = await mount(slidesHTML(3), { fx: 'fade' });
		const next = inst.root.querySelector('.iview-nextNav');
		next.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		await wait();
		expect(inst.index).toBe(1);
	});

	it('builds the control nav with an active item', async () => {
		const inst = await mount(slidesHTML(3), { fx: 'fade', controlNav: true });
		const controls = inst.root.querySelectorAll('.iview-control');
		expect(controls.length).toBe(3);
		expect(controls[0].classList.contains('active')).toBe(true);
		expect(controls[0].getAttribute('aria-current')).toBe('true');
		controls[2].click();
		await wait();
		expect(inst.index).toBe(2);
		expect(controls[2].classList.contains('active')).toBe(true);
		expect(controls[0].classList.contains('active')).toBe(false);
		expect(inst.root.querySelector('.iview-tooltip')).not.toBeNull();
	});

	it('controlNavNextPrev adds buttons only without the direction nav', async () => {
		const a = await mount(slidesHTML(2), { controlNav: true, directionNav: true });
		expect(a.root.querySelector('.iview-controlPrevNav')).toBeNull();
		a.destroy();
		const b = await mount(slidesHTML(2), { controlNav: true, directionNav: false });
		expect(b.root.querySelector('.iview-controlPrevNav')).not.toBeNull();
		expect(b.root.querySelector('.iview-controlNextNav')).not.toBeNull();
	});

	it('controlNavThumbs shows thumbnails', async () => {
		document.body.innerHTML = `<div id="s">
			<div data-iview:image="a.jpg" data-iview:thumbnail="a_t.jpg"></div>
			<div data-iview:image="b.jpg"></div>
		</div>`;
		const inst = await mount(null, { controlNav: true, controlNavThumbs: true });
		const imgs = inst.root.querySelectorAll('.iview-control img');
		expect(Array.from(imgs, (i) => i.getAttribute('src'))).toEqual(['a_t.jpg', 'b.jpg']);
		expect(inst.root.querySelector('.iview-tooltip')).toBeNull();
	});
});

describe('keyboard', () => {
	it('arrow keys navigate', async () => {
		const inst = await mount(slidesHTML(3), { fx: 'fade' });
		key('ArrowRight');
		await wait();
		expect(inst.index).toBe(1);
		key('ArrowLeft');
		await wait();
		expect(inst.index).toBe(0);
	});

	it('ignores keys while typing in a field', async () => {
		const inst = await mount(slidesHTML(3), { fx: 'fade' });
		const input = document.createElement('input');
		document.body.appendChild(input);
		key('ArrowRight', input);
		await wait();
		expect(inst.index).toBe(0);
	});

	it('keyboardNav: false disables it', async () => {
		const inst = await mount(slidesHTML(3), { fx: 'fade', keyboardNav: false });
		key('ArrowRight');
		await wait();
		expect(inst.index).toBe(0);
	});

	it('only the focused slider reacts when there are several', async () => {
		document.body.innerHTML = slidesHTML(3, { id: 'a' }) + slidesHTML(3, { id: 'b' });
		const a = await mount(null, { fx: 'fade' }, '#a');
		const b = await mount(null, { fx: 'fade' }, '#b');
		b.root.focus();
		key('ArrowRight', b.root);
		await wait();
		expect(a.index).toBe(0);
		expect(b.index).toBe(1);
	});
});

describe('touch', () => {
	it('swiping left goes to the next slide', async () => {
		const inst = await mount(slidesHTML(3), { fx: 'fade' });
		const slide = inst.slides[0];
		pointer(slide, 'pointerdown', 300, 100);
		pointer(slide, 'pointerup', 200, 110);
		await wait();
		expect(inst.index).toBe(1);
		pointer(inst.slides[1], 'pointerdown', 200, 100);
		pointer(inst.slides[1], 'pointerup', 300, 100);
		await wait();
		expect(inst.index).toBe(0);
	});

	it('ignores short or vertical moves', async () => {
		const inst = await mount(slidesHTML(3), { fx: 'fade' });
		pointer(inst.slides[0], 'pointerdown', 300, 100);
		pointer(inst.slides[0], 'pointerup', 290, 100);
		pointer(inst.slides[0], 'pointerdown', 300, 100);
		pointer(inst.slides[0], 'pointerup', 200, 300);
		await wait();
		expect(inst.index).toBe(0);
	});

	it('touchNav: false disables swiping (#2)', async () => {
		const inst = await mount(slidesHTML(3), { fx: 'fade', touchNav: false });
		pointer(inst.slides[0], 'pointerdown', 300, 100);
		pointer(inst.slides[0], 'pointerup', 100, 100);
		await wait();
		expect(inst.index).toBe(0);
	});

	it('a swipe does not follow the slide link', async () => {
		document.body.innerHTML = `<div id="s">
			<div data-iview:image="a.jpg" data-iview:link="https://example.com/a"></div>
			<div data-iview:image="b.jpg"></div>
		</div>`;
		const inst = await mount(null, { fx: 'fade' });
		const link = inst.root.querySelector('.iview-link');
		const clicked = vi.fn((e) => e.preventDefault());
		document.addEventListener('click', clicked);
		pointer(link, 'pointerdown', 300, 100);
		pointer(link, 'pointerup', 100, 100);
		link.click();
		expect(clicked).not.toHaveBeenCalled();
		document.removeEventListener('click', clicked);
		await wait();
	});
});

describe('captions', () => {
	it('animate in every time a slide is shown (#18)', async () => {
		const inst = await mount(slidesHTML(2), { fx: 'fade', captionSpeed: 500 });
		const cap = inst.slides[0].querySelector('.iview-caption');
		await wait(1000);
		expect(cap.style.left).toBe('10px');
		expect(cap.style.opacity).toBe('1');

		inst.next();
		await wait();
		expect(cap.style.opacity).toBe('0');
		inst.next();
		// After the slide transition (1000ms), the caption starts again from
		// its wipeRight start position: x - width = 10 - 200.
		await wait(1050);
		const left = parseFloat(cap.style.left);
		expect(left).toBeLessThan(0);
		expect(left).toBeGreaterThanOrEqual(-190);
		await wait(1000);
		expect(cap.style.left).toBe('10px');
		expect(cap.style.top).toBe('20px');
		expect(cap.style.opacity).toBe('1');
	});

	it('supports the documented caption names (wipeTop, expandBottom...)', async () => {
		document.body.innerHTML = `<div id="s"><div data-iview:image="a.jpg">
			<div class="iview-caption" data-x="0" data-y="100" data-height="50" data-width="10" data-transition="wipeTop">A</div>
			<div class="iview-caption" data-x="0" data-y="100" data-height="50" data-width="10" data-transition="expandBottom">B</div>
		</div></div>`;
		const inst = await mount(null, { captionSpeed: 1000 });
		const [a, b] = inst.slides[0].querySelectorAll('.iview-caption');
		expect(a.style.top).toBe('50px'); // y - h: comes from above
		expect(b.style.top).toBe('150px'); // y + h with height 0: grows upwards
		expect(b.style.height).toBe('0px');
		await wait(2000);
		expect(a.style.top).toBe('100px');
		expect(b.style.height).toBe('50px');
	});

	it('centers captions without data-x / data-y', async () => {
		document.body.innerHTML = `<div id="s"><div data-iview:image="a.jpg">
			<div class="iview-caption" data-width="100" data-height="50">A</div>
		</div></div>`;
		const inst = await mount(null, {});
		await wait(1000);
		const cap = inst.slides[0].querySelector('.iview-caption');
		// jsdom has no layout, so the outer size falls back to data-width/height.
		expect(cap.style.left).toBe('400px');
		expect(cap.style.top).toBe('225px');
	});

	it('accepts percentages', async () => {
		document.body.innerHTML = `<div id="s"><div data-iview:image="a.jpg">
			<div class="iview-caption" data-x="10%" data-y="50%" data-width="100" data-height="50">A</div>
		</div></div>`;
		const inst = await mount(null, {});
		await wait(1000);
		const cap = inst.slides[0].querySelector('.iview-caption');
		expect(cap.style.left).toBe('90px');
		expect(cap.style.top).toBe('250px');
	});
});

describe('slides without images (#5) and broken images', () => {
	it('shows caption-only slides with a fade', async () => {
		document.body.innerHTML = `<div id="s">
			<div data-iview:image="a.jpg"></div>
			<div style="background:#123"><div class="iview-caption" data-x="5" data-y="5">Text only</div></div>
		</div>`;
		const inst = await mount(null, { fx: 'zigzag-top' });
		expect(inst.slides[1].querySelector('.iview-slide-image')).toBeNull();
		inst.next();
		await wait(10);
		expect(inst.slides[1].style.display).toBe('block');
		expect(inst.stage.querySelectorAll('.iview-block').length).toBe(0);
		await wait();
		expect(inst.index).toBe(1);
		expect(visibleSlides(inst)).toEqual([inst.slides[1]]);
		expect(inst.slides[1].style.opacity).toBe('');
	});

	it('treats a broken image like a slide without an image', async () => {
		document.body.innerHTML = `<div id="s">
			<div data-iview:image="a.jpg"></div>
			<div data-iview:image="broken.jpg"></div>
		</div>`;
		const inst = await mount(null, { fx: 'block-random' });
		inst.next();
		await wait();
		expect(inst.index).toBe(1);
		expect(inst.slides[1].querySelector('.iview-slide-image').hasAttribute('src')).toBe(false);
	});
});

describe('links (#1, #13) and image maps (#7)', () => {
	it('makes the whole slide a link', async () => {
		document.body.innerHTML = `<div id="s">
			<div data-iview:image="a.jpg" data-iview:link="https://example.com/" data-iview:target="_blank" data-iview:alt="Spring sale"></div>
			<div data-iview-image="b.jpg" data-iview-link="/b"></div>
		</div>`;
		const inst = await mount(null);
		const [a, b] = inst.root.querySelectorAll('.iview-link');
		expect(a.getAttribute('href')).toBe('https://example.com/');
		expect(a.getAttribute('target')).toBe('_blank');
		expect(a.getAttribute('rel')).toBe('noopener noreferrer');
		expect(a.getAttribute('aria-label')).toBe('Spring sale');
		expect(b.getAttribute('href')).toBe('/b');
		expect(b.hasAttribute('target')).toBe(false);
		expect(inst.slides[0].querySelector('img').getAttribute('alt')).toBe('Spring sale');
	});

	it('passes usemap to the slide image', async () => {
		document.body.innerHTML = `<div id="s"><div data-iview:image="a.jpg" data-iview:usemap="#m"></div></div>`;
		const inst = await mount(null);
		expect(inst.slides[0].querySelector('img').getAttribute('usemap')).toBe('#m');
	});
});

describe('video slides', () => {
	const videoHTML = `<div id="s">
		<div data-iview:image="v.jpg" data-iview:type="video">
			<iframe src="https://player.vimeo.com/video/1?byline=0"></iframe>
			<div class="iview-caption" data-x="5" data-y="5">Video</div>
		</div>
		<div data-iview:image="b.jpg"></div>
	</div>`;

	it('moves the player into a panel and loads it only when opened', async () => {
		const inst = await mount(videoHTML, { fx: 'fade' });
		const slide = inst.slides[0];
		const panel = slide.querySelector('.iview-video-show');
		const iframe = panel.querySelector('iframe');
		expect(iframe).not.toBeNull();
		expect(iframe.hasAttribute('src')).toBe(false);
		expect(panel.style.display).toBe('none');

		slide.querySelector('.iview-slide-image').click();
		expect(panel.style.display).toBe('block');
		expect(iframe.getAttribute('src')).toBe('https://player.vimeo.com/video/1?byline=0&autoplay=1');
		await wait(5000);
		expect(inst.index).toBe(0); // the slider waits while the video is open

		panel.querySelector('.iview-video-close').click();
		expect(iframe.hasAttribute('src')).toBe(false);
		await wait(1100);
		expect(panel.style.display).toBe('none');
	});

	it('closes and stops the video when navigating away (#6)', async () => {
		const inst = await mount(videoHTML, { fx: 'fade', controlNav: true });
		const panel = inst.slides[0].querySelector('.iview-video-show');
		inst.slides[0].click();
		expect(panel.style.display).toBe('block');
		inst.root.querySelectorAll('.iview-control')[1].click();
		expect(panel.style.display).toBe('none');
		expect(panel.querySelector('iframe').hasAttribute('src')).toBe(false);
		await wait();
		expect(inst.index).toBe(1);
	});

	it('clicking a caption does not open the video', async () => {
		const inst = await mount(videoHTML);
		inst.slides[0].querySelector('.iview-caption').click();
		expect(inst.slides[0].querySelector('.iview-video-show').style.display).toBe('none');
	});

	it('data-iview-autoplay opens the video when the slide is shown (#20)', async () => {
		const html = videoHTML.replace('data-iview:type="video"', 'data-iview:type="video" data-iview-autoplay');
		const inst = await mount(html, { fx: 'fade' });
		expect(inst.slides[0].querySelector('.iview-video-show').style.display).toBe('block');
	});

	it('videoAutoplay: false loads the player without autoplay', async () => {
		const inst = await mount(videoHTML, { videoAutoplay: false });
		inst.slides[0].click();
		expect(inst.slides[0].querySelector('iframe').getAttribute('src')).toBe('https://player.vimeo.com/video/1?byline=0');
	});

	it('plays and pauses <video> elements', async () => {
		document.body.innerHTML = `<div id="s"><div data-iview:image="v.jpg" data-iview:type="video"><video src="v.mp4"></video></div><div data-iview:image="b.jpg"></div></div>`;
		const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
		const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
		const inst = await mount(null);
		inst.slides[0].click();
		expect(play).toHaveBeenCalled();
		inst.next();
		expect(pause).toHaveBeenCalled();
		await wait();
	});
});

describe('RTL (#11)', () => {
	it('detects rtl from the CSS direction', async () => {
		const inst = await mount(slidesHTML(2, { attrs: 'style="direction: rtl"' }));
		expect(inst.rtl).toBe(true);
		expect(inst.root.classList.contains('iview-rtl')).toBe(true);
	});

	it('rtl: true sets dir and mirrors the controls', async () => {
		const inst = await mount(slidesHTML(3), { rtl: true, controlNav: true, directionNav: false, timerPosition: 'top-right', timerX: 12 });
		expect(inst.root.getAttribute('dir')).toBe('rtl');
		// The "previous" button carries the right-hand class so LTR skins work.
		const prev = inst.root.querySelector('[data-action="prev"]');
		expect(prev.classList.contains('iview-controlNextNav')).toBe(true);
		const items = Array.from(inst.root.querySelectorAll('.iview-control'), (a) => a.textContent);
		expect(items).toEqual(['3', '2', '1']);
		expect(inst.timer.el.style.left).toBe('12px');
		expect(inst.timer.el.style.right).toBe('');
		expect(inst.stage.style.transformOrigin).toMatch(/^100% 0(px)?$/);
	});

	it('swaps the arrow keys and swipe direction', async () => {
		const inst = await mount(slidesHTML(3), { rtl: true, fx: 'fade' });
		key('ArrowLeft');
		await wait();
		expect(inst.index).toBe(1);
		pointer(inst.slides[1], 'pointerdown', 100, 100);
		pointer(inst.slides[1], 'pointerup', 300, 100);
		await wait();
		expect(inst.index).toBe(2);
	});

	it('measures caption x from the right edge', async () => {
		const inst = await mount(slidesHTML(2), { rtl: true });
		await wait(1000);
		const cap = inst.slides[0].querySelector('.iview-caption');
		expect(cap.style.left).toBe(900 - 10 - 200 + 'px');
	});
});

describe('destroy()', () => {
	it('restores the original markup', async () => {
		document.body.innerHTML = slidesHTML(3, { attrs: 'class="hero" style="color: red;"' });
		const root = document.getElementById('s');
		const before = root.outerHTML;
		const inst = await mount(null, { controlNav: true });
		inst.next();
		await wait(50);
		inst.destroy();
		expect(root.outerHTML).toBe(before);
		expect(IView.getInstance(root)).toBeNull();
	});

	it('restores video slides', async () => {
		document.body.innerHTML = `<div id="s"><div data-iview:image="v.jpg" data-iview:type="video"><iframe src="https://example.com/v"></iframe></div><div data-iview:image="b.jpg"></div></div>`;
		const root = document.getElementById('s');
		const before = root.outerHTML;
		const inst = await mount(null);
		inst.slides[0].click();
		inst.destroy();
		expect(root.outerHTML).toBe(before);
	});

	it('removes listeners and stops the clock', async () => {
		const inst = await mount(slidesHTML(3), { fx: 'fade', pauseTime: 200 });
		const onAfterChange = vi.fn();
		inst.on('afterChange', onAfterChange);
		inst.destroy();
		key('ArrowRight');
		await wait(5000);
		expect(onAfterChange).not.toHaveBeenCalled();
	});

	it('fires the destroy event', async () => {
		const inst = await mount(slidesHTML(2));
		const fn = vi.fn();
		inst.root.addEventListener('iview:destroy', fn);
		inst.destroy();
		inst.destroy();
		expect(fn).toHaveBeenCalledTimes(1);
	});
});

describe('accessibility', () => {
	it('labels the carousel and its slides', async () => {
		const inst = await mount(slidesHTML(2), { ariaLabel: 'Featured' });
		expect(inst.root.getAttribute('role')).toBe('region');
		expect(inst.root.getAttribute('aria-roledescription')).toBe('carousel');
		expect(inst.root.getAttribute('aria-label')).toBe('Featured');
		expect(inst.slides[1].getAttribute('aria-label')).toBe('Slide 2 of 2');
		expect(inst.stage.getAttribute('aria-live')).toBe('off');
		inst.pause();
		expect(inst.stage.getAttribute('aria-live')).toBe('polite');
	});

	it('reducedMotion: true uses a short fade and no caption movement', async () => {
		const inst = await mount(slidesHTML(2), { reducedMotion: true, fx: 'zigzag-top' });
		inst.next();
		await wait(10);
		expect(inst.stage.querySelectorAll('.iview-block').length).toBe(0);
		await wait(400);
		expect(inst.index).toBe(1);
		const cap = inst.slides[1].querySelector('.iview-caption');
		expect(cap.style.left).toBe('10px');
	});
});

describe('static API', () => {
	it('IView.init creates one slider per match', async () => {
		document.body.innerHTML = slidesHTML(2, { id: 'a' }) + slidesHTML(2, { id: 'b' });
		const list = IView.init('#a, #b', { width: 300, height: 200 }).map(track);
		expect(list.length).toBe(2);
		expect(IView.getInstance('#b')).toBe(list[1]);
	});

	it('exposes version, defaults and transitions', () => {
		expect(IView.version).toBe('3.0.0');
		expect(IView.defaults.fx).toBe('random');
		expect(IView.transitions.length).toBe(34);
	});
});
