import { describe, expect, it } from 'vitest';
import { easings, resolveEasing, cubicBezier } from '../src/easing.js';
import { imageGeometry, normalizeEffect } from '../src/transitions.js';
import { pieSegment, timerType } from '../src/timer.js';
import { TRANSITIONS } from '../src/defaults.js';
import { shuffle, splitList, cssUrl } from '../src/utils.js';

describe('easing', () => {
	it.each(Object.keys(easings))('%s starts at 0 and ends at 1', (name) => {
		const fn = easings[name];
		expect(fn(0)).toBeCloseTo(0, 5);
		expect(fn(1)).toBeCloseTo(1, 5);
	});

	it('resolves names case-insensitively, CSS keywords and cubic-bezier()', () => {
		expect(resolveEasing('easeOutBounce')).toBe(easings.easeOutBounce);
		expect(resolveEasing('EASEINOUTELASTIC')).toBe(easings.easeInOutElastic);
		expect(resolveEasing('ease-in-out')(0.5)).toBeCloseTo(0.5, 2);
		expect(resolveEasing('cubic-bezier(0, 0, 1, 1)')(0.3)).toBeCloseTo(0.3, 3);
		const fn = (t) => t;
		expect(resolveEasing(fn)).toBe(fn);
	});

	it('falls back for unknown names', () => {
		expect(resolveEasing('nope')).toBe(easings.easeOutQuad);
		expect(resolveEasing(undefined, 'linear')).toBe(easings.linear);
	});

	it('cubicBezier matches the CSS ease curve', () => {
		const ease = cubicBezier(0.25, 0.1, 0.25, 1);
		expect(ease(0.25)).toBeCloseTo(0.4085, 2);
		expect(ease(0.5)).toBeCloseTo(0.8024, 2);
	});
});

describe('transitions', () => {
	it('keeps every built-in name', () => {
		for (const fx of TRANSITIONS) expect(normalizeEffect(fx)).toBe(fx);
	});

	it('maps slice-* to strip-* and unknown names to fade', () => {
		expect(normalizeEffect('slice-top-fade')).toBe('strip-top-fade');
		expect(normalizeEffect(' Strip-Down-Left ')).toBe('strip-down-left');
		expect(normalizeEffect('nope')).toBe('fade');
		expect(normalizeEffect('')).toBe('fade');
	});

	it('mirrors horizontal effects in RTL', () => {
		expect(normalizeEffect('slide-in-right', true)).toBe('slide-in-left');
		expect(normalizeEffect('left-curtain', true)).toBe('right-curtain');
		expect(normalizeEffect('strip-left-fade', true)).toBe('strip-right-fade');
		expect(normalizeEffect('top-curtain', true)).toBe('top-curtain');
	});

	it('computes image geometry for each fit mode', () => {
		const img = { width: 1000, height: 500 };
		expect(imageGeometry(img, 500, 500, 'cover')).toEqual({ x: -250, y: 0, w: 1000, h: 500 });
		expect(imageGeometry(img, 500, 500, 'contain')).toEqual({ x: 0, y: 125, w: 500, h: 250 });
		expect(imageGeometry(img, 500, 500, 'fill')).toEqual({ x: 0, y: 0, w: 500, h: 500 });
		expect(imageGeometry(img, 500, 500, 'none')).toEqual({ x: 0, y: 0, w: 1000, h: 500 });
		expect(imageGeometry(null, 300, 200, 'cover')).toEqual({ x: 0, y: 0, w: 300, h: 200 });
	});
});

describe('timer', () => {
	it('normalises the timer option (#4)', () => {
		expect(timerType('Pie')).toBe('pie');
		expect(timerType('360Bar')).toBe('360bar');
		expect(timerType(' bar ')).toBe('bar');
		expect(timerType('none')).toBeNull();
		expect(timerType(false)).toBeNull();
		expect(timerType(undefined)).toBeNull();
	});

	it('draws pie segments', () => {
		expect(pieSegment(10, 10, 9, 0)).toBe('');
		expect(pieSegment(10, 10, 9, 0.25)).toBe('M10,10L10,1A9,9 0 0,1 19.000,10.000Z');
		expect(pieSegment(10, 10, 9, 0.75)).toMatch(/A9,9 0 1,1 1\.000,10\.000Z$/);
		expect(pieSegment(10, 10, 9, 1)).toMatch(/^M10,1A9,9 0 1,1/);
	});
});

describe('utils', () => {
	it('shuffle keeps every item', () => {
		const input = Array.from({ length: 50 }, (_, i) => i);
		const out = shuffle(input);
		expect(out).not.toBe(input);
		expect(out.slice().sort((a, b) => a - b)).toEqual(input);
	});

	it('splitList trims and lower-cases', () => {
		expect(splitList(' Fade, ZIGZAG-top ,,')).toEqual(['fade', 'zigzag-top']);
		expect(splitList(null)).toEqual([]);
	});

	it('cssUrl escapes quotes', () => {
		expect(cssUrl('a"b.jpg')).toBe('url("a\\22 b.jpg")');
	});
});
