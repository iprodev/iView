/**
 * Default options. Every v2 option keeps its name and default value; options
 * marked "new in v3" are additions.
 */
export const defaults = {
	// Transitions
	fx: 'random', // 'random', one effect, or a set like 'left-curtain,fade,zigzag-top'
	easing: 'easeOutQuad',
	strips: 20,
	blockCols: 10,
	blockRows: 5,
	animationSpeed: 500,

	// Timing
	pauseTime: 5000,
	startSlide: 0,
	randomStart: false,
	autoAdvance: true,
	pauseOnHover: false,
	pauseOnHidden: true, // new in v3: pause while the browser tab is hidden
	loop: true, // new in v3: false stops on the last slide

	// Direction navigation (previous / next)
	directionNav: true,
	directionNavHoverOpacity: 0.6,

	// Control navigation (1, 2, 3 ... / thumbnails)
	controlNav: false,
	controlNavNextPrev: true,
	controlNavHoverOpacity: 0.6,
	controlNavThumbs: false,
	controlNavTooltip: true,
	tooltipX: 5,
	tooltipY: -5,

	// Captions
	captionSpeed: 500,
	captionEasing: 'easeInOutSine',
	captionOpacity: 1,

	// Input
	keyboardNav: true,
	touchNav: true,

	// Labels (translate these for other languages)
	nextLabel: 'Next',
	previousLabel: 'Previous',
	playLabel: 'Play',
	pauseLabel: 'Pause',
	closeLabel: 'Close',
	slideLabel: 'Slide {n} of {total}', // new in v3: accessible slide names
	ariaLabel: 'Image slider', // new in v3

	// Timer
	timer: 'Pie', // 'Pie', '360Bar', 'Bar' or 'none' / false
	timerBg: '#000',
	timerColor: '#EEE',
	timerOpacity: 0.5,
	timerDiameter: 30,
	timerPadding: 4,
	timerStroke: 3,
	timerBarStroke: 1,
	timerBarStrokeColor: '#EEE',
	timerBarStrokeStyle: 'solid',
	timerPosition: 'top-right',
	timerX: 10,
	timerY: 10,

	// Layout (new in v3)
	width: null, // design width in px; default: the element's size, else the first image
	height: null,
	responsive: true, // scale the slider to fit its container
	imageFit: 'cover', // 'cover', 'contain', 'fill' or 'none'
	rtl: 'auto', // 'auto' (from the CSS direction), true or false
	reducedMotion: 'auto', // 'auto' (follow the OS setting), true or false
	preload: 'first', // 'first': start as soon as the first image loads; 'all': wait for every image

	// Video slides (new in v3)
	videoAutoplay: true, // start playback when the video panel opens

	// Callbacks. `this` is the IView instance.
	onBeforeChange: null,
	onAfterChange: null,
	onAfterLoad: null,
	onLastSlide: null,
	onSlideShowEnd: null,
	onPause: null,
	onPlay: null,
};

/** All built-in slide transitions, in the order used for `fx: 'random'`. */
export const TRANSITIONS = [
	'left-curtain',
	'right-curtain',
	'top-curtain',
	'bottom-curtain',
	'strip-down-right',
	'strip-down-left',
	'strip-up-right',
	'strip-up-left',
	'strip-up-down',
	'strip-up-down-left',
	'strip-left-right',
	'strip-left-right-down',
	'slide-in-right',
	'slide-in-left',
	'slide-in-up',
	'slide-in-down',
	'fade',
	'block-random',
	'block-fade',
	'block-fade-reverse',
	'block-expand',
	'block-expand-reverse',
	'block-expand-random',
	'zigzag-top',
	'zigzag-bottom',
	'zigzag-grow-top',
	'zigzag-grow-bottom',
	'zigzag-drop-top',
	'zigzag-drop-bottom',
	'strip-left-fade',
	'strip-right-fade',
	'strip-top-fade',
	'strip-bottom-fade',
	'block-drop-random',
];

/** Caption effects. Aliases from the v2 documentation map to the code names. */
export const CAPTION_EFFECTS = {
	fade: 'fade',
	wipedown: 'wipedown',
	wipetop: 'wipedown',
	wipeup: 'wipeup',
	wipebottom: 'wipeup',
	wiperight: 'wiperight',
	wipeleft: 'wipeleft',
	expanddown: 'expanddown',
	expandtop: 'expanddown',
	expandup: 'expandup',
	expandbottom: 'expandup',
	expandright: 'expandright',
	expandleft: 'expandleft',
};
