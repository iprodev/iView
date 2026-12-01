/**
 * Optional jQuery adapter. Keeps the v2 API working on jQuery 1.9 through 4.x:
 *
 *   $('#slider').iView({ fx: 'fade' });        // create
 *   $('#slider').iView('next');                // call a method
 *   $('#slider').iView('instance');            // get the IView instance
 *   $('#slider').trigger('iView:pause');       // v2 event commands
 *   $('#slider').trigger('iView:goSlide', [2]);
 */
// Named import on purpose: the CommonJS build turns a default import of
// ./iview.cjs into the module object instead of the class.
import { IView } from './iview.js';

const NS = '.iviewLegacy';

/** v2 command events and the method each one calls. */
const COMMANDS = {
	'iView:pause': (inst) => inst.pause(),
	'iView:play': (inst) => inst.play(),
	'iView:next': (inst) => inst.next(),
	'iView:previous': (inst) => inst.prev(),
	'iView:goSlide': (inst, index) => inst.goTo(index),
	'iView:destroy': (inst) => inst.destroy(),
	'iView:refresh': (inst) => inst.refresh(),
};

/**
 * Register `$.fn.iView` on a jQuery object. Safe to call more than once.
 * @param {any} $ jQuery
 * @returns {any} the same jQuery object
 */
export function installJQuery($) {
	if (!$ || !$.fn) return $;
	if ($.fn.iView && $.fn.iView.IView === IView) return $;

	function plugin(options, ...args) {
		if (typeof options === 'string') {
			const method = options;
			let result;
			this.each(function () {
				const inst = IView.getInstance(this);
				if (!inst) return;
				if (method === 'instance') {
					if (result === undefined) result = inst;
					return;
				}
				const member = inst[method];
				if (method.charAt(0) === '_' || member === undefined) {
					throw new Error('iView: unknown method "' + method + '"');
				}
				const value = typeof member === 'function' ? member.apply(inst, args) : member;
				if (result === undefined && value !== inst && !(value && typeof value.then === 'function')) {
					result = value;
				}
			});
			return result === undefined ? this : result;
		}

		return this.each(function () {
			const $el = $(this);
			const inst = new IView(this, $.extend({}, options));
			$el.off(NS);
			for (const name in COMMANDS) {
				$el.on(name + NS, function (event, value) {
					// Ignore the same event bubbling up from a nested slider.
					if (event.target !== event.currentTarget) return;
					COMMANDS[name](inst, value);
				});
			}
			inst.on('destroy', () => $el.off(NS));
		});
	}

	plugin.IView = IView;
	plugin.defaults = IView.defaults;
	plugin.version = IView.version;
	$.fn.iView = plugin;
	$.iView = IView;
	return $;
}

IView.installJQuery = installJQuery;

if (typeof window !== 'undefined' && window.jQuery) installJQuery(window.jQuery);

export { IView };
export default IView;
