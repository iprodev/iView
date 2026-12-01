// Type definitions for iView Slider v3

export type EasingName =
	| 'linear' | 'swing'
	| 'easeInQuad' | 'easeOutQuad' | 'easeInOutQuad'
	| 'easeInCubic' | 'easeOutCubic' | 'easeInOutCubic'
	| 'easeInQuart' | 'easeOutQuart' | 'easeInOutQuart'
	| 'easeInQuint' | 'easeOutQuint' | 'easeInOutQuint'
	| 'easeInSine' | 'easeOutSine' | 'easeInOutSine'
	| 'easeInExpo' | 'easeOutExpo' | 'easeInOutExpo'
	| 'easeInCirc' | 'easeOutCirc' | 'easeInOutCirc'
	| 'easeInElastic' | 'easeOutElastic' | 'easeInOutElastic'
	| 'easeInBack' | 'easeOutBack' | 'easeInOutBack'
	| 'easeInBounce' | 'easeOutBounce' | 'easeInOutBounce'
	| 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';

export type Easing = EasingName | (string & {}) | ((t: number) => number);

export type TransitionName =
	| 'random'
	| 'left-curtain' | 'right-curtain' | 'top-curtain' | 'bottom-curtain'
	| 'strip-down' | 'strip-down-right' | 'strip-down-left'
	| 'strip-up-right' | 'strip-up-left'
	| 'strip-up-down' | 'strip-up-down-right' | 'strip-up-down-left'
	| 'strip-left-right' | 'strip-left-right-up' | 'strip-left-right-down'
	| 'slide-in-right' | 'slide-in-left' | 'slide-in-up' | 'slide-in-down'
	| 'fade'
	| 'block-random' | 'block-fade' | 'block-fade-reverse'
	| 'block-expand' | 'block-expand-reverse' | 'block-expand-random' | 'block-drop-random'
	| 'zigzag-top' | 'zigzag-bottom' | 'zigzag-grow-top' | 'zigzag-grow-bottom'
	| 'zigzag-drop-top' | 'zigzag-drop-bottom'
	| 'strip-left-fade' | 'strip-right-fade' | 'strip-top-fade' | 'strip-bottom-fade';

export interface IViewEventDetail {
	/** Index of the slide the event is about (the incoming slide for beforeChange). */
	index: number;
	/** Index of the slide that was showing before. */
	previous: number;
	total: number;
	slide: HTMLElement | null;
	instance: IView;
}

export type IViewCallback = (this: IView, detail: IViewEventDetail) => void;

export type IViewEventName =
	| 'load' | 'beforeChange' | 'afterChange' | 'lastSlide' | 'end'
	| 'play' | 'pause' | 'videoOpen' | 'videoClose' | 'destroy';

export interface IViewOptions {
	/** 'random', one effect, or a comma separated set picked at random. */
	fx?: TransitionName | (string & {});
	easing?: Easing;
	strips?: number;
	blockCols?: number;
	blockRows?: number;
	animationSpeed?: number;

	pauseTime?: number;
	startSlide?: number;
	randomStart?: boolean;
	autoAdvance?: boolean;
	pauseOnHover?: boolean;
	pauseOnHidden?: boolean;
	loop?: boolean;

	directionNav?: boolean;
	directionNavHoverOpacity?: number;

	controlNav?: boolean;
	controlNavNextPrev?: boolean;
	controlNavHoverOpacity?: number;
	controlNavThumbs?: boolean;
	controlNavTooltip?: boolean;
	tooltipX?: number;
	tooltipY?: number;

	captionSpeed?: number;
	captionEasing?: Easing;
	captionOpacity?: number;

	keyboardNav?: boolean;
	touchNav?: boolean;

	nextLabel?: string;
	previousLabel?: string;
	playLabel?: string;
	pauseLabel?: string;
	closeLabel?: string;
	/** Accessible slide name. `{n}` and `{total}` are replaced. */
	slideLabel?: string;
	ariaLabel?: string;

	timer?: 'Pie' | '360Bar' | 'Bar' | 'pie' | '360bar' | 'bar' | 'none' | false;
	timerBg?: string;
	timerColor?: string;
	timerOpacity?: number;
	/** Diameter in px; for the Bar timer also a percentage such as '50%'. */
	timerDiameter?: number | string;
	timerPadding?: number;
	timerStroke?: number;
	timerBarStroke?: number;
	timerBarStrokeColor?: string;
	timerBarStrokeStyle?: string;
	/** e.g. 'top-right', 'bottom-left', 'middle-center'. Mirrored in RTL. */
	timerPosition?: string;
	timerX?: number;
	timerY?: number;

	width?: number | null;
	height?: number | null;
	responsive?: boolean;
	imageFit?: 'cover' | 'contain' | 'fill' | 'none';
	rtl?: 'auto' | boolean;
	reducedMotion?: 'auto' | boolean;
	preload?: 'first' | 'all';
	videoAutoplay?: boolean;

	onBeforeChange?: IViewCallback | null;
	onAfterChange?: IViewCallback | null;
	onAfterLoad?: IViewCallback | null;
	onLastSlide?: IViewCallback | null;
	onSlideShowEnd?: IViewCallback | null;
	/** Alias of onSlideShowEnd (the spelling used in the v2 docs). */
	onSlideshowEnd?: IViewCallback | null;
	onPause?: IViewCallback | null;
	onPlay?: IViewCallback | null;
}

export declare class IView {
	constructor(target: string | HTMLElement, options?: IViewOptions);

	readonly root: HTMLElement;
	readonly options: Required<IViewOptions>;
	/** Zero-based index of the current slide. */
	readonly index: number;
	readonly current: number;
	readonly total: number;
	readonly width: number;
	readonly height: number;
	readonly scale: number;
	readonly rtl: boolean;
	readonly paused: boolean;
	readonly isAnimating: boolean;
	readonly slides: HTMLElement[];

	next(): Promise<boolean>;
	prev(): Promise<boolean>;
	previous(): Promise<boolean>;
	goTo(index: number): Promise<boolean>;
	play(): this;
	pause(): this;
	stop(): this;
	toggle(): this;
	refresh(): this;
	destroy(): void;

	on(event: IViewEventName, handler: (this: IView, detail: IViewEventDetail) => void): this;
	off(event?: IViewEventName, handler?: (this: IView, detail: IViewEventDetail) => void): this;

	static version: string;
	static defaults: Required<IViewOptions>;
	static easing: Record<string, (t: number) => number>;
	static transitions: TransitionName[];
	static getInstance(target: string | HTMLElement): IView | null;
	static init(targets: string | ArrayLike<HTMLElement> | HTMLElement, options?: IViewOptions): IView[];
	static loadImage(src: string): Promise<{ src: string; ok: boolean; width: number; height: number }>;
	static resolveEasing(value: Easing, fallback?: string): (t: number) => number;
	/** Register $.fn.iView on a jQuery object (available in the jQuery builds). */
	static installJQuery?: (jq: any) => any;
}

export declare function installJQuery(jq: any): any;

export default IView;

declare global {
	interface HTMLElementEventMap {
		'iview:load': CustomEvent<IViewEventDetail>;
		'iview:beforechange': CustomEvent<IViewEventDetail>;
		'iview:afterchange': CustomEvent<IViewEventDetail>;
		'iview:lastslide': CustomEvent<IViewEventDetail>;
		'iview:end': CustomEvent<IViewEventDetail>;
		'iview:play': CustomEvent<IViewEventDetail>;
		'iview:pause': CustomEvent<IViewEventDetail>;
		'iview:videoopen': CustomEvent<IViewEventDetail>;
		'iview:videoclose': CustomEvent<IViewEventDetail>;
		'iview:destroy': CustomEvent<IViewEventDetail>;
	}
	interface Window {
		IView: typeof IView;
	}
}
