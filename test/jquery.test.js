import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import jq4 from 'jquery';
import jq3 from 'jquery3';
import IView, { installJQuery } from '../src/jquery.js';
import { setup, slidesHTML, teardown, track, wait } from './helpers.js';

beforeEach(setup);
afterEach(teardown);

describe.each([
	['jQuery 3', jq3],
	['jQuery 4', jq4],
])('%s adapter (#22, #14, #16)', (name, $) => {
	installJQuery($);

	it('creates a slider and returns the jQuery set', async () => {
		document.body.innerHTML = slidesHTML(3);
		const $el = $('#s');
		const ret = $el.iView({ width: 900, height: 500, fx: 'fade' });
		expect(ret).toBe($el);
		await wait(0);
		const inst = track($el.iView('instance'));
		expect(inst).toBeInstanceOf(IView);
		expect(inst.total).toBe(3);
	});

	it('supports the v2 trigger API', async () => {
		document.body.innerHTML = slidesHTML(4);
		const $el = $('#s').iView({ width: 900, height: 500, fx: 'fade' });
		await wait(0);
		const inst = track($el.iView('instance'));

		$el.trigger('iView:next');
		await wait();
		expect(inst.index).toBe(1);

		$el.trigger('iView:previous');
		await wait();
		expect(inst.index).toBe(0);

		$el.trigger('iView:goSlide', [2]);
		await wait();
		expect(inst.index).toBe(2);

		$el.trigger('iView:pause');
		expect(inst.paused).toBe(true);
		$el.trigger('iView:play');
		expect(inst.paused).toBe(false);
	});

	it('calls methods by name', async () => {
		document.body.innerHTML = slidesHTML(3);
		const $el = $('#s').iView({ width: 900, height: 500, fx: 'fade' });
		await wait(0);
		const inst = track($el.iView('instance'));
		expect($el.iView('next')).toBe($el);
		await wait();
		expect(inst.index).toBe(1);
		expect($el.iView('pause')).toBe($el);
		expect($el.iView('paused')).toBe(true);
		expect($el.iView('current')).toBe(1);
		expect(() => $el.iView('nope')).toThrow(/unknown method/);
		expect(() => $el.iView('_change')).toThrow(/unknown method/);
	});

	it('jQuery can listen to iView events', async () => {
		document.body.innerHTML = slidesHTML(2);
		const seen = [];
		const $el = $('#s')
			.on('iview:afterchange', (e) => seen.push(e.originalEvent.detail.index))
			.iView({ width: 900, height: 500, fx: 'fade' });
		await wait(0);
		track($el.iView('instance'));
		$el.trigger('iView:next');
		await wait();
		expect(seen).toEqual([1]);
	});

	it('initialises every element in the set and cleans up on destroy', async () => {
		document.body.innerHTML = slidesHTML(2, { id: 'a' }) + slidesHTML(2, { id: 'b' });
		const $els = $('#a, #b').iView({ width: 300, height: 200 });
		await wait(0);
		expect(IView.getInstance('#a')).not.toBeNull();
		expect(IView.getInstance('#b')).not.toBeNull();
		$els.iView('destroy');
		expect(IView.getInstance('#a')).toBeNull();
		expect(document.querySelector('.iviewSlider')).toBeNull();
	});

	it('exposes the class and defaults', () => {
		expect($.fn.iView.IView).toBe(IView);
		expect($.fn.iView.defaults.timer).toBe('Pie');
		expect($.iView).toBe(IView);
	});
});
