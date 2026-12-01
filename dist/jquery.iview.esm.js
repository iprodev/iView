/*!
 * iView Slider v3.0.0
 * https://github.com/iprodev/iview
 * Copyright (c) 2012-2026 Hemin Chawroka Yekshava (iProDev)
 * Released under the MIT license
 */

// src/jquery.js
import { IView } from "./iview.esm.js";
var NS = ".iviewLegacy";
var COMMANDS = {
  "iView:pause": (inst) => inst.pause(),
  "iView:play": (inst) => inst.play(),
  "iView:next": (inst) => inst.next(),
  "iView:previous": (inst) => inst.prev(),
  "iView:goSlide": (inst, index) => inst.goTo(index),
  "iView:destroy": (inst) => inst.destroy(),
  "iView:refresh": (inst) => inst.refresh()
};
function installJQuery($) {
  if (!$ || !$.fn) return $;
  if ($.fn.iView && $.fn.iView.IView === IView) return $;
  function plugin(options, ...args) {
    if (typeof options === "string") {
      const method = options;
      let result;
      this.each(function() {
        const inst = IView.getInstance(this);
        if (!inst) return;
        if (method === "instance") {
          if (result === void 0) result = inst;
          return;
        }
        const member = inst[method];
        if (method.charAt(0) === "_" || member === void 0) {
          throw new Error('iView: unknown method "' + method + '"');
        }
        const value = typeof member === "function" ? member.apply(inst, args) : member;
        if (result === void 0 && value !== inst && !(value && typeof value.then === "function")) {
          result = value;
        }
      });
      return result === void 0 ? this : result;
    }
    return this.each(function() {
      const $el = $(this);
      const inst = new IView(this, $.extend({}, options));
      $el.off(NS);
      for (const name in COMMANDS) {
        $el.on(name + NS, function(event, value) {
          if (event.target !== event.currentTarget) return;
          COMMANDS[name](inst, value);
        });
      }
      inst.on("destroy", () => $el.off(NS));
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
if (typeof window !== "undefined" && window.jQuery) installJQuery(window.jQuery);
var jquery_default = IView;
export {
  IView,
  jquery_default as default,
  installJQuery
};
