/*!
 * iView Slider v3.0.0
 * https://github.com/iprodev/iview
 * Copyright (c) 2012-2026 Hemin Chawroka Yekshava (iProDev)
 * Released under the MIT license
 */
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/jquery.js
var jquery_exports = {};
__export(jquery_exports, {
  IView: () => import_iview.IView,
  default: () => jquery_default,
  installJQuery: () => installJQuery
});
module.exports = __toCommonJS(jquery_exports);
var import_iview = require("./iview.cjs");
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
  if ($.fn.iView && $.fn.iView.IView === import_iview.IView) return $;
  function plugin(options, ...args) {
    if (typeof options === "string") {
      const method = options;
      let result;
      this.each(function() {
        const inst = import_iview.IView.getInstance(this);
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
      const inst = new import_iview.IView(this, $.extend({}, options));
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
  plugin.IView = import_iview.IView;
  plugin.defaults = import_iview.IView.defaults;
  plugin.version = import_iview.IView.version;
  $.fn.iView = plugin;
  $.iView = import_iview.IView;
  return $;
}
import_iview.IView.installJQuery = installJQuery;
if (typeof window !== "undefined" && window.jQuery) installJQuery(window.jQuery);
var jquery_default = import_iview.IView;
