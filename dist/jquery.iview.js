/*!
 * iView Slider v3.0.0
 * https://github.com/iprodev/iview
 * Copyright (c) 2012-2026 Hemin Chawroka Yekshava (iProDev)
 * Released under the MIT license
 */
(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/defaults.js
  var defaults = {
    // Transitions
    fx: "random",
    // 'random', one effect, or a set like 'left-curtain,fade,zigzag-top'
    easing: "easeOutQuad",
    strips: 20,
    blockCols: 10,
    blockRows: 5,
    animationSpeed: 500,
    // Timing
    pauseTime: 5e3,
    startSlide: 0,
    randomStart: false,
    autoAdvance: true,
    pauseOnHover: false,
    pauseOnHidden: true,
    // new in v3: pause while the browser tab is hidden
    loop: true,
    // new in v3: false stops on the last slide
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
    captionEasing: "easeInOutSine",
    captionOpacity: 1,
    // Input
    keyboardNav: true,
    touchNav: true,
    // Labels (translate these for other languages)
    nextLabel: "Next",
    previousLabel: "Previous",
    playLabel: "Play",
    pauseLabel: "Pause",
    closeLabel: "Close",
    slideLabel: "Slide {n} of {total}",
    // new in v3: accessible slide names
    ariaLabel: "Image slider",
    // new in v3
    // Timer
    timer: "Pie",
    // 'Pie', '360Bar', 'Bar' or 'none' / false
    timerBg: "#000",
    timerColor: "#EEE",
    timerOpacity: 0.5,
    timerDiameter: 30,
    timerPadding: 4,
    timerStroke: 3,
    timerBarStroke: 1,
    timerBarStrokeColor: "#EEE",
    timerBarStrokeStyle: "solid",
    timerPosition: "top-right",
    timerX: 10,
    timerY: 10,
    // Layout (new in v3)
    width: null,
    // design width in px; default: the element's size, else the first image
    height: null,
    responsive: true,
    // scale the slider to fit its container
    imageFit: "cover",
    // 'cover', 'contain', 'fill' or 'none'
    rtl: "auto",
    // 'auto' (from the CSS direction), true or false
    reducedMotion: "auto",
    // 'auto' (follow the OS setting), true or false
    preload: "first",
    // 'first': start as soon as the first image loads; 'all': wait for every image
    // Video slides (new in v3)
    videoAutoplay: true,
    // start playback when the video panel opens
    // Callbacks. `this` is the IView instance.
    onBeforeChange: null,
    onAfterChange: null,
    onAfterLoad: null,
    onLastSlide: null,
    onSlideShowEnd: null,
    onPause: null,
    onPlay: null
  };
  var TRANSITIONS = [
    "left-curtain",
    "right-curtain",
    "top-curtain",
    "bottom-curtain",
    "strip-down-right",
    "strip-down-left",
    "strip-up-right",
    "strip-up-left",
    "strip-up-down",
    "strip-up-down-left",
    "strip-left-right",
    "strip-left-right-down",
    "slide-in-right",
    "slide-in-left",
    "slide-in-up",
    "slide-in-down",
    "fade",
    "block-random",
    "block-fade",
    "block-fade-reverse",
    "block-expand",
    "block-expand-reverse",
    "block-expand-random",
    "zigzag-top",
    "zigzag-bottom",
    "zigzag-grow-top",
    "zigzag-grow-bottom",
    "zigzag-drop-top",
    "zigzag-drop-bottom",
    "strip-left-fade",
    "strip-right-fade",
    "strip-top-fade",
    "strip-bottom-fade",
    "block-drop-random"
  ];
  var CAPTION_EFFECTS = {
    fade: "fade",
    wipedown: "wipedown",
    wipetop: "wipedown",
    wipeup: "wipeup",
    wipebottom: "wipeup",
    wiperight: "wiperight",
    wipeleft: "wipeleft",
    expanddown: "expanddown",
    expandtop: "expanddown",
    expandup: "expandup",
    expandbottom: "expandup",
    expandright: "expandright",
    expandleft: "expandleft"
  };

  // src/easing.js
  var PI = Math.PI;
  var c1 = 1.70158;
  var c2 = c1 * 1.525;
  var c3 = c1 + 1;
  var c4 = 2 * PI / 3;
  var c5 = 2 * PI / 4.5;
  function bounceOut(t) {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  }
  var easings = {
    linear: (t) => t,
    swing: (t) => 0.5 - Math.cos(t * PI) / 2,
    easeInQuad: (t) => t * t,
    easeOutQuad: (t) => 1 - (1 - t) * (1 - t),
    easeInOutQuad: (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
    easeInCubic: (t) => t * t * t,
    easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
    easeInOutCubic: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    easeInQuart: (t) => t * t * t * t,
    easeOutQuart: (t) => 1 - Math.pow(1 - t, 4),
    easeInOutQuart: (t) => t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2,
    easeInQuint: (t) => t * t * t * t * t,
    easeOutQuint: (t) => 1 - Math.pow(1 - t, 5),
    easeInOutQuint: (t) => t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2,
    easeInSine: (t) => 1 - Math.cos(t * PI / 2),
    easeOutSine: (t) => Math.sin(t * PI / 2),
    easeInOutSine: (t) => -(Math.cos(PI * t) - 1) / 2,
    easeInExpo: (t) => t === 0 ? 0 : Math.pow(2, 10 * t - 10),
    easeOutExpo: (t) => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
    easeInOutExpo: (t) => t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2,
    easeInCirc: (t) => 1 - Math.sqrt(1 - t * t),
    easeOutCirc: (t) => Math.sqrt(1 - Math.pow(t - 1, 2)),
    easeInOutCirc: (t) => t < 0.5 ? (1 - Math.sqrt(1 - Math.pow(2 * t, 2))) / 2 : (Math.sqrt(1 - Math.pow(-2 * t + 2, 2)) + 1) / 2,
    easeInElastic: (t) => t === 0 ? 0 : t === 1 ? 1 : -Math.pow(2, 10 * t - 10) * Math.sin((t * 10 - 10.75) * c4),
    easeOutElastic: (t) => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1,
    easeInOutElastic: (t) => t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? -(Math.pow(2, 20 * t - 10) * Math.sin((20 * t - 11.125) * c5)) / 2 : Math.pow(2, -20 * t + 10) * Math.sin((20 * t - 11.125) * c5) / 2 + 1,
    easeInBack: (t) => c3 * t * t * t - c1 * t * t,
    easeOutBack: (t) => 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2),
    easeInOutBack: (t) => t < 0.5 ? Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2) / 2 : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2,
    easeInBounce: (t) => 1 - bounceOut(1 - t),
    easeOutBounce: bounceOut,
    easeInOutBounce: (t) => t < 0.5 ? (1 - bounceOut(1 - 2 * t)) / 2 : (1 + bounceOut(2 * t - 1)) / 2
  };
  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1;
    const bx = 3 * (x2 - x1) - cx;
    const ax = 1 - cx - bx;
    const cy = 3 * y1;
    const by = 3 * (y2 - y1) - cy;
    const ay = 1 - cy - by;
    const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
    const sampleY = (t) => ((ay * t + by) * t + cy) * t;
    const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    function solveX(x) {
      let t = x;
      for (let i = 0; i < 8; i++) {
        const err = sampleX(t) - x;
        if (Math.abs(err) < 1e-6) return t;
        const d = sampleDX(t);
        if (Math.abs(d) < 1e-6) break;
        t -= err / d;
      }
      let lo = 0;
      let hi = 1;
      t = x;
      while (lo < hi) {
        const v = sampleX(t);
        if (Math.abs(v - x) < 1e-6) return t;
        if (x > v) lo = t;
        else hi = t;
        t = (hi - lo) / 2 + lo;
        if (hi - lo < 1e-7) break;
      }
      return t;
    }
    return (t) => t <= 0 ? 0 : t >= 1 ? 1 : sampleY(solveX(t));
  }
  var CSS_KEYWORDS = {
    ease: [0.25, 0.1, 0.25, 1],
    "ease-in": [0.42, 0, 1, 1],
    "ease-out": [0, 0, 0.58, 1],
    "ease-in-out": [0.42, 0, 0.58, 1]
  };
  var lowerCaseIndex = /* @__PURE__ */ new Map();
  function indexEasings() {
    lowerCaseIndex.clear();
    for (const name in easings) lowerCaseIndex.set(name.toLowerCase(), easings[name]);
  }
  indexEasings();
  var bezierCache = /* @__PURE__ */ new Map();
  function resolveEasing(value, fallback = "easeOutQuad") {
    if (typeof value === "function") return value;
    if (typeof value === "string") {
      const key = value.trim();
      if (easings[key]) return easings[key];
      const lower = key.toLowerCase();
      if (lowerCaseIndex.size !== Object.keys(easings).length) indexEasings();
      if (lowerCaseIndex.has(lower)) return lowerCaseIndex.get(lower);
      if (CSS_KEYWORDS[lower]) return cubicBezier(...CSS_KEYWORDS[lower]);
      const m = /^cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)$/i.exec(key);
      if (m) {
        if (!bezierCache.has(lower)) bezierCache.set(lower, cubicBezier(+m[1], +m[2], +m[3], +m[4]));
        return bezierCache.get(lower);
      }
    }
    return fallback === null ? easings.easeOutQuad : resolveEasing(fallback, null);
  }

  // src/utils.js
  var UNITLESS = /* @__PURE__ */ new Set(["opacity", "zIndex", "flexGrow", "flexShrink", "order", "scale"]);
  function css(el, styles) {
    for (const key in styles) {
      const value = styles[key];
      if (value === null || value === void 0 || value === "") {
        el.style[key] = "";
      } else if (typeof value === "number" && !UNITLESS.has(key)) {
        el.style[key] = value + "px";
      } else {
        el.style[key] = String(value);
      }
    }
    return el;
  }
  function createEl(tag, className, attrs, children) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (attrs) {
      for (const name in attrs) {
        const value = attrs[name];
        if (value === false || value === null || value === void 0) continue;
        el.setAttribute(name, value === true ? "" : String(value));
      }
    }
    if (children) {
      for (const child of children) {
        el.append(child);
      }
    }
    return el;
  }
  function attr(el, ...names) {
    for (const name of names) {
      if (el.hasAttribute(name)) return el.getAttribute(name);
    }
    return null;
  }
  function slideAttr(el, key) {
    const value = attr(el, "data-iview-" + key, "data-iview:" + key);
    return value === null ? null : value.trim();
  }
  function toNumber(value, fallback) {
    if (value === null || value === void 0 || value === "") return fallback;
    const n = typeof value === "number" ? value : parseFloat(String(value));
    return Number.isFinite(n) ? n : fallback;
  }
  function shuffle(input) {
    const arr = input.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function splitList(value) {
    if (!value) return [];
    return String(value).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  }
  function prefersReducedMotion() {
    return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  var raf = typeof requestAnimationFrame === "function" ? (cb) => requestAnimationFrame(cb) : (cb) => setTimeout(() => cb(now()), 16);
  var caf = typeof cancelAnimationFrame === "function" ? (id) => cancelAnimationFrame(id) : (id) => clearTimeout(id);
  function now() {
    return typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
  }
  function resolveElement(target) {
    if (!target) return null;
    if (typeof target === "string") return document.querySelector(target);
    if (target.nodeType === 1) return (
      /** @type {HTMLElement} */
      target
    );
    if (target[0] && target[0].nodeType === 1) return target[0];
    return null;
  }
  function cssUrl(src) {
    return 'url("' + String(src).replace(/["\\\n\r]/g, (c) => "\\" + c.charCodeAt(0).toString(16) + " ") + '")';
  }

  // src/tween.js
  var active = /* @__PURE__ */ new Set();
  var scheduled = false;
  function schedule() {
    if (scheduled || !active.size) return;
    scheduled = true;
    raf(tick);
  }
  function tick() {
    scheduled = false;
    const t = now();
    for (const tw of Array.from(active)) step(tw, t);
    schedule();
  }
  function apply(tw, progress) {
    const styles = {};
    for (const key in tw.to) {
      styles[key] = tw.from[key] + (tw.to[key] - tw.from[key]) * progress;
    }
    css(tw.el, styles);
  }
  function step(tw, t) {
    if (!active.has(tw) || t < tw.start) return;
    const p = tw.duration > 0 ? Math.min(1, (t - tw.start) / tw.duration) : 1;
    apply(tw, p >= 1 ? 1 : tw.ease(p));
    if (p >= 1) {
      active.delete(tw);
      tw.resolve(true);
    }
  }
  function readNumber(el, key) {
    const inline = parseFloat(el.style[key]);
    if (Number.isFinite(inline)) return inline;
    if (typeof getComputedStyle === "function") {
      const computed = parseFloat(getComputedStyle(el)[key]);
      if (Number.isFinite(computed)) return computed;
    }
    return key === "opacity" ? 1 : 0;
  }
  function animate(el, from, to, opts = {}) {
    var _a, _b;
    const duration = Math.max(0, (_a = opts.duration) != null ? _a : 400);
    const delay = Math.max(0, (_b = opts.delay) != null ? _b : 0);
    const start = {};
    for (const key in to) {
      start[key] = from && from[key] !== void 0 ? from[key] : readNumber(el, key);
    }
    if (from) css(el, from);
    for (const tw of active) {
      if (tw.el === el && Object.keys(tw.to).some((k) => k in to)) {
        active.delete(tw);
        tw.resolve(false);
      }
    }
    return new Promise((resolve) => {
      const tw = {
        el,
        from: start,
        to,
        start: now() + delay,
        duration,
        ease: resolveEasing(opts.easing),
        owner: opts.owner,
        resolve
      };
      if (duration === 0 && delay === 0) {
        apply(tw, 1);
        resolve(true);
        return;
      }
      active.add(tw);
      schedule();
    });
  }
  function stop(owner, jumpToEnd = false) {
    for (const tw of Array.from(active)) {
      if (tw.owner === owner || tw.el === owner) {
        if (jumpToEnd) apply(tw, 1);
        active.delete(tw);
        tw.resolve(false);
      }
    }
  }

  // src/transitions.js
  var KNOWN = /* @__PURE__ */ new Set([
    ...TRANSITIONS,
    "strip-down",
    "strip-left-right-up",
    "strip-up-down-right"
  ]);
  var RTL_MIRROR = {
    "strip-up-right": "strip-up-left",
    "strip-up-left": "strip-up-right",
    "strip-down": "strip-down-left",
    "strip-down-right": "strip-down-left",
    "strip-down-left": "strip-down-right",
    "strip-up-down": "strip-up-down-left",
    "strip-up-down-right": "strip-up-down-left",
    "strip-up-down-left": "strip-up-down-right",
    "slide-in-right": "slide-in-left",
    "slide-in-left": "slide-in-right",
    "left-curtain": "right-curtain",
    "right-curtain": "left-curtain",
    "strip-left-fade": "strip-right-fade",
    "strip-right-fade": "strip-left-fade"
  };
  function normalizeEffect(name, rtl = false) {
    let fx = String(name || "").trim().toLowerCase().replace(/^slice-/, "strip-");
    if (!KNOWN.has(fx)) fx = "fade";
    if (rtl && RTL_MIRROR[fx]) fx = RTL_MIRROR[fx];
    return fx;
  }
  function imageGeometry(image, W, H, fit) {
    const iw = image && image.width;
    const ih = image && image.height;
    if (!iw || !ih || fit === "fill") return { x: 0, y: 0, w: W, h: H };
    if (fit === "none") return { x: 0, y: 0, w: iw, h: ih };
    const s = fit === "contain" ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih);
    const w = iw * s;
    const h = ih * s;
    return { x: (W - w) / 2, y: (H - h) / 2, w, h };
  }
  function background(ctx, offsetX, offsetY) {
    const g = ctx.geometry;
    return {
      backgroundImage: cssUrl(ctx.src),
      backgroundRepeat: "no-repeat",
      backgroundSize: g.w + "px " + g.h + "px",
      backgroundPosition: g.x - offsetX + "px " + (g.y - offsetY) + "px"
    };
  }
  function addStrips(ctx, vertical, count) {
    const total = vertical ? ctx.height : ctx.width;
    const n = Math.max(1, Math.min(Math.floor(count) || 1, total || 1));
    const size = Math.round(total / n);
    const pieces = [];
    for (let i = 0; i < n; i++) {
      const offset = size * i;
      const len = i === n - 1 ? total - offset : size;
      const el = createEl("div", "iview-strip");
      css(el, vertical ? { ...background(ctx, 0, offset), top: offset, left: 0, width: 0, height: len, opacity: 0 } : { ...background(ctx, offset, 0), left: offset, top: 0, width: len, height: 0, opacity: 0 });
      ctx.layer.appendChild(el);
      pieces.push({ el, len, offset });
    }
    return pieces;
  }
  function addBlocks(ctx) {
    const cols = Math.max(1, Math.floor(ctx.blockCols) || 1);
    const rows = Math.max(1, Math.floor(ctx.blockRows) || 1);
    const bw = Math.round(ctx.width / cols);
    const bh = Math.round(ctx.height / rows);
    const grid = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        const left = c * bw;
        const top = r * bh;
        const width = c === cols - 1 ? ctx.width - left : bw;
        const height = r === rows - 1 ? ctx.height - top : bh;
        const el = createEl("div", "iview-block");
        css(el, { ...background(ctx, left, top), left, top, width, height, opacity: 0 });
        ctx.layer.appendChild(el);
        row.push({ el, left, top, width, height });
      }
      grid.push(ctx.rtl ? row.reverse() : row);
    }
    return grid;
  }
  function single(ctx, styles) {
    const el = createEl("div", "iview-strip");
    css(el, { ...background(ctx, 0, 0), left: 0, top: 0, width: ctx.width, height: ctx.height, opacity: 0, ...styles });
    ctx.layer.appendChild(el);
    return el;
  }
  function runTransition(fx, ctx) {
    const speed = ctx.speed;
    const easing = ctx.easing;
    const owner = ctx.owner;
    const run = (el, from, to, duration, delay, ease = easing) => animate(el, from, to, { duration, delay, easing: ease, owner });
    const jobs = [];
    switch (fx) {
      case "strip-up-right":
      case "strip-up-left": {
        let strips = addStrips(ctx, false, ctx.strips);
        if (fx === "strip-up-left") strips = strips.reverse();
        strips.forEach((s, i) => {
          css(s.el, { top: "", bottom: 0 });
          jobs.push(run(s.el, { height: 0, opacity: 0 }, { height: ctx.height, opacity: 1 }, speed, 100 + i * 50));
        });
        break;
      }
      case "strip-down":
      case "strip-down-right":
      case "strip-down-left": {
        let strips = addStrips(ctx, false, ctx.strips);
        if (fx === "strip-down-left") strips = strips.reverse();
        strips.forEach((s, i) => {
          jobs.push(run(s.el, { height: 0, opacity: 0 }, { height: ctx.height, opacity: 1 }, speed, 100 + i * 50));
        });
        break;
      }
      case "strip-left-right":
      case "strip-left-right-up":
      case "strip-left-right-down": {
        let strips = addStrips(ctx, true, ctx.strips);
        if (fx === "strip-left-right-down") strips = strips.reverse();
        strips.forEach((s, i) => {
          if (i % 2 === 1) {
            css(s.el, { left: "", right: 0, backgroundPosition: "" });
            s.el.style.backgroundPosition = "right " + (ctx.width - ctx.geometry.x - ctx.geometry.w) + "px top " + (ctx.geometry.y - s.offset) + "px";
          }
          jobs.push(run(s.el, { width: 0, opacity: 0 }, { width: ctx.width, opacity: 1 }, speed, 100 + i * 50));
        });
        break;
      }
      case "strip-up-down":
      case "strip-up-down-right":
      case "strip-up-down-left": {
        let strips = addStrips(ctx, false, ctx.strips);
        if (fx === "strip-up-down-left") strips = strips.reverse();
        strips.forEach((s, i) => {
          if (i % 2 === 1) css(s.el, { top: "", bottom: 0 });
          jobs.push(run(s.el, { height: 0, opacity: 0 }, { height: ctx.height, opacity: 1 }, speed, 100 + i * 50));
        });
        break;
      }
      case "left-curtain":
      case "right-curtain":
      case "top-curtain":
      case "bottom-curtain": {
        const horizontal = fx === "left-curtain" || fx === "right-curtain";
        let strips = addStrips(ctx, !horizontal, ctx.strips);
        if (fx === "right-curtain" || fx === "bottom-curtain") strips = strips.reverse();
        strips.forEach((s, i) => {
          if (horizontal) {
            css(s.el, { height: ctx.height });
            jobs.push(run(s.el, { width: 0, opacity: 0 }, { width: s.len, opacity: 1 }, speed, 100 + i * 50));
          } else {
            css(s.el, { width: ctx.width });
            jobs.push(run(s.el, { height: 0, opacity: 0 }, { height: s.len, opacity: 1 }, speed, 100 + i * 50));
          }
        });
        break;
      }
      case "strip-left-fade":
      case "strip-right-fade":
      case "strip-top-fade":
      case "strip-bottom-fade": {
        const horizontal = fx === "strip-left-fade" || fx === "strip-right-fade";
        let strips = addStrips(ctx, !horizontal, ctx.strips);
        if (fx === "strip-right-fade" || fx === "strip-bottom-fade") strips = strips.reverse();
        strips.forEach((s, i) => {
          css(s.el, horizontal ? { width: s.len, height: ctx.height } : { width: ctx.width, height: s.len });
          jobs.push(run(s.el, { opacity: 0 }, { opacity: 1 }, speed * 1.7, 100 + i * 35));
        });
        break;
      }
      case "slide-in-up":
      case "slide-in-down": {
        const el = single(ctx, {});
        const top = fx === "slide-in-up" ? -ctx.height : ctx.height;
        jobs.push(run(el, { top, opacity: 0 }, { top: 0, opacity: 1 }, speed * 2, 0));
        break;
      }
      case "zigzag-top":
      case "zigzag-bottom":
      case "zigzag-grow-top":
      case "zigzag-grow-bottom":
      case "zigzag-drop-top":
      case "zigzag-drop-bottom": {
        const grid = addBlocks(ctx);
        let order = [];
        grid.forEach((row, r) => {
          order = order.concat(r % 2 === 1 ? row.slice().reverse() : row);
        });
        if (fx.endsWith("-bottom")) order.reverse();
        const grow = fx.startsWith("zigzag-grow");
        const drop = fx.startsWith("zigzag-drop");
        order.forEach((b, i) => {
          const delay = 100 + i * 20;
          if (grow) {
            jobs.push(run(b.el, { opacity: 0, width: 0, height: 0 }, { opacity: 1, width: b.width, height: b.height }, speed, delay));
          } else if (drop) {
            jobs.push(run(b.el, { opacity: 0, top: b.top - 50 }, { opacity: 1, top: b.top }, speed, delay));
          } else {
            jobs.push(run(b.el, { opacity: 0 }, { opacity: 1 }, speed * 2, delay, "easeInOutExpo"));
          }
        });
        break;
      }
      case "block-fade":
      case "block-fade-reverse":
      case "block-expand":
      case "block-expand-reverse": {
        let grid = addBlocks(ctx);
        if (fx.endsWith("-reverse")) grid = grid.reverse().map((row) => row.slice().reverse());
        const rows = grid.length;
        const cols = grid[0].length;
        const expand = fx.startsWith("block-expand");
        for (let wave = 0; wave < cols + rows - 1; wave++) {
          for (let r = 0; r < rows; r++) {
            const c = wave - r;
            if (c < 0 || c >= cols) continue;
            const b = grid[r][c];
            const from = expand ? { opacity: 0, width: 0, height: 0 } : { opacity: 0 };
            const to = expand ? { opacity: 1, width: b.width, height: b.height } : { opacity: 1 };
            jobs.push(run(b.el, from, to, speed / 1.3, 100 + wave * 100));
          }
        }
        break;
      }
      case "block-random":
      case "block-expand-random":
      case "block-drop-random": {
        const blocks = shuffle(addBlocks(ctx).flat());
        blocks.forEach((b, i) => {
          const delay = 100 + i * 20;
          if (fx === "block-expand-random") {
            jobs.push(run(b.el, { opacity: 0, width: 0, height: 0 }, { opacity: 1, width: b.width, height: b.height }, speed, delay));
          } else if (fx === "block-drop-random") {
            jobs.push(run(b.el, { opacity: 0, top: b.top - 50 }, { opacity: 1, top: b.top }, speed, delay));
          } else {
            jobs.push(run(b.el, { opacity: 0 }, { opacity: 1 }, speed, delay));
          }
        });
        break;
      }
      case "slide-in-right":
      case "slide-in-left":
      case "fade":
      default: {
        const el = single(ctx, {});
        const left = fx === "slide-in-right" ? ctx.width : fx === "slide-in-left" ? -ctx.width : 0;
        jobs.push(run(el, { left, opacity: 0 }, { left: 0, opacity: 1 }, speed * 2, 0));
        break;
      }
    }
    return Promise.all(jobs).then(() => void 0);
  }
  function fadeElementIn(el, speed, easing, owner) {
    return animate(el, { opacity: 0 }, { opacity: 1 }, { duration: speed * 2, easing, owner }).then(() => void 0);
  }

  // src/timer.js
  var SVG_NS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const name in attrs) el.setAttribute(name, String(attrs[name]));
    return el;
  }
  function timerType(value) {
    if (value === false || value === null || value === void 0) return null;
    const t = String(value).trim().toLowerCase();
    if (t === "pie" || t === "360bar" || t === "bar") return t;
    return null;
  }
  var Timer = class {
    /**
     * @param {HTMLElement} root     slider root, the timer is appended to it
     * @param {Object} o             resolved iView options
     * @param {'pie'|'360bar'|'bar'} type
     * @param {boolean} rtl
     */
    constructor(root, o, type, rtl) {
      this.type = type;
      this.o = o;
      this.rtl = rtl;
      this.progress = -1;
      this.el = createEl("div", "iview-timer iview-timer-" + type, {
        role: "button",
        tabindex: "0"
      });
      this._build();
      this.setPosition();
      this.set(0);
      root.appendChild(this.el);
    }
    _build() {
      const o = this.o;
      const padding = toNumber(o.timerPadding, 0);
      const stroke = toNumber(o.timerStroke, 0);
      css(this.el, { opacity: o.timerOpacity });
      if (this.type === "bar") {
        const width = typeof o.timerDiameter === "string" && /%$/.test(o.timerDiameter.trim()) ? o.timerDiameter.trim() : toNumber(o.timerDiameter, 30);
        css(this.el, {
          width,
          height: stroke,
          padding,
          background: o.timerBg,
          border: toNumber(o.timerBarStroke, 0) + "px " + o.timerBarStrokeStyle + " " + o.timerBarStrokeColor
        });
        this.bar = createEl("div", "iview-timer-bar");
        css(this.bar, { width: 0, height: stroke, background: o.timerColor });
        this.el.appendChild(this.bar);
        return;
      }
      const diameter = toNumber(o.timerDiameter, 30);
      const r = diameter / 2;
      const ring = this.type === "360bar" ? stroke : 0;
      const size = diameter + padding * 2 + ring * 2;
      const c = size / 2;
      css(this.el, { width: size, height: size });
      const svg = svgEl("svg", {
        width: size,
        height: size,
        viewBox: "0 0 " + size + " " + size,
        "aria-hidden": "true",
        focusable: "false"
      });
      if (this.type === "pie") {
        svg.appendChild(svgEl("circle", { cx: c, cy: c, r: Math.max(0, c - 1), fill: o.timerBg }));
        this.path = svgEl("path", { fill: o.timerColor, d: "" });
        this.radius = Math.max(0, r - 1);
        this.center = c;
        svg.appendChild(this.path);
      } else {
        svg.appendChild(svgEl("circle", {
          cx: c,
          cy: c,
          r,
          fill: "none",
          stroke: o.timerBg,
          "stroke-width": stroke + padding * 2
        }));
        this.circumference = 2 * Math.PI * r;
        this.arc = svgEl("circle", {
          cx: c,
          cy: c,
          r,
          fill: "none",
          stroke: o.timerColor,
          "stroke-width": stroke,
          "stroke-linecap": "round",
          "stroke-dasharray": this.circumference,
          "stroke-dashoffset": this.circumference,
          transform: "rotate(-90 " + c + " " + c + ")"
        });
        svg.appendChild(this.arc);
      }
      this.el.appendChild(svg);
    }
    /** Position the timer from `timerPosition`, `timerX` and `timerY`. */
    setPosition() {
      const o = this.o;
      const x = toNumber(o.timerX, 0);
      const y = toNumber(o.timerY, 0);
      const half = this.type === "bar" ? 0 : toNumber(o.timerDiameter, 30) / 2;
      const styles = { top: "", bottom: "", left: "", right: "" };
      for (let part of String(o.timerPosition || "top-right").toLowerCase().split("-")) {
        part = part.trim();
        if (this.rtl && part === "left") part = "right";
        else if (this.rtl && part === "right") part = "left";
        if (part === "top") {
          styles.top = y;
          styles.bottom = "";
        } else if (part === "middle") {
          styles.top = "calc(50% + " + (y - half) + "px)";
          styles.bottom = "";
        } else if (part === "bottom") {
          styles.bottom = y;
          styles.top = "";
        } else if (part === "left") {
          styles.left = x;
          styles.right = "";
        } else if (part === "center") {
          styles.left = "calc(50% + " + (x - half) + "px)";
          styles.right = "";
        } else if (part === "right") {
          styles.right = x;
          styles.left = "";
        }
      }
      css(this.el, styles);
    }
    /** @param {number} p progress between 0 and 1 */
    set(p) {
      p = Math.max(0, Math.min(1, p));
      if (p === this.progress) return;
      this.progress = p;
      if (this.type === "bar") {
        this.bar.style.width = p * 100 + "%";
      } else if (this.type === "pie") {
        this.path.setAttribute("d", pieSegment(this.center, this.center, this.radius, p));
      } else {
        this.arc.setAttribute("stroke-dashoffset", String(this.circumference * (1 - p)));
        this.arc.style.visibility = p === 0 ? "hidden" : "";
      }
    }
    /** Reflect the play state in the class, title and accessible label. */
    setPaused(paused, labels) {
      this.el.classList.toggle("paused", paused);
      const label = paused ? labels.play : labels.pause;
      this.el.setAttribute("title", label);
      this.el.setAttribute("aria-label", label);
    }
    setVisible(visible) {
      this.el.style.opacity = visible ? String(this.o.timerOpacity) : "0";
    }
    destroy() {
      this.el.remove();
    }
  };
  function pieSegment(cx, cy, r, p) {
    if (p <= 0 || r <= 0) return "";
    if (p >= 0.9999) {
      return "M" + cx + "," + (cy - r) + "A" + r + "," + r + " 0 1,1 " + (cx - 0.01) + "," + (cy - r) + "Z";
    }
    const angle = p * 2 * Math.PI - Math.PI / 2;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    const large = p > 0.5 ? 1 : 0;
    return "M" + cx + "," + cy + "L" + cx + "," + (cy - r) + "A" + r + "," + r + " 0 " + large + ",1 " + x.toFixed(3) + "," + y.toFixed(3) + "Z";
  }

  // src/iview.js
  var VERSION = "3.0.0";
  var instances = /* @__PURE__ */ new WeakMap();
  var imageCache = /* @__PURE__ */ new Map();
  var CALLBACKS = {
    beforeChange: "onBeforeChange",
    afterChange: "onAfterChange",
    load: "onAfterLoad",
    lastSlide: "onLastSlide",
    end: "onSlideShowEnd",
    pause: "onPause",
    play: "onPlay"
  };
  var CAPTION_RTL_MIRROR = {
    wipeleft: "wiperight",
    wiperight: "wipeleft",
    expandleft: "expandright",
    expandright: "expandleft"
  };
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
        if (typeof img.decode === "function") img.decode().then(() => finish(true), () => finish(true));
        else finish(true);
      };
      img.onerror = () => finish(false);
      img.decoding = "async";
      img.src = src;
    });
    imageCache.set(src, promise);
    return promise;
  }
  function normalizeOptions(options) {
    const o = { ...defaults, ...options || {} };
    if (options && typeof options.onSlideshowEnd === "function" && typeof options.onSlideShowEnd !== "function") {
      o.onSlideShowEnd = options.onSlideshowEnd;
    }
    for (const key of ["strips", "blockCols", "blockRows", "animationSpeed", "pauseTime", "captionSpeed", "captionOpacity", "startSlide", "directionNavHoverOpacity", "controlNavHoverOpacity", "tooltipX", "tooltipY", "timerOpacity"]) {
      o[key] = toNumber(o[key], defaults[key]);
    }
    o.pauseTime = Math.max(1, o.pauseTime);
    o.animationSpeed = Math.max(0, o.animationSpeed);
    o.captionSpeed = Math.max(0, o.captionSpeed);
    return o;
  }
  function captionPosition(value, total, outer) {
    if (value === null || value === void 0 || value === "" || String(value).trim().toLowerCase() === "center") {
      return (total - outer) / 2;
    }
    const s = String(value).trim();
    if (s.endsWith("%")) return total * parseFloat(s) / 100;
    return toNumber(s, (total - outer) / 2);
  }
  var Restorer = class {
    constructor() {
      this.attrs = /* @__PURE__ */ new Map();
    }
    save(el, name) {
      let map = this.attrs.get(el);
      if (!map) {
        map = /* @__PURE__ */ new Map();
        this.attrs.set(el, map);
      }
      if (!map.has(name)) map.set(name, el.getAttribute(name));
    }
    set(el, name, value) {
      this.save(el, name);
      el.setAttribute(name, value);
    }
    style(el, styles) {
      this.save(el, "style");
      css(el, styles);
    }
    addClass(el, ...names) {
      this.save(el, "class");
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
  };
  var IView = class _IView {
    /**
     * @param {string|HTMLElement} target element or selector
     * @param {Partial<typeof defaults>} [options]
     */
    constructor(target, options) {
      __publicField(this, "_tick", () => {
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
      });
      const root = resolveElement(target);
      if (!root) throw new Error("iView: element not found: " + target);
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
      this._handlers = {};
      this._restore = new Restorer();
      this._cleanups = [];
      this._timeouts = /* @__PURE__ */ new Set();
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
        busy: true
      };
      instances.set(root, this);
      this._init();
    }
    // ------------------------------------------------------------------ setup
    _init() {
      const o = this.options;
      const root = this.root;
      const R = this._restore;
      const direction = typeof getComputedStyle === "function" ? getComputedStyle(root).direction : "";
      this.rtl = o.rtl === "auto" ? direction === "rtl" : !!o.rtl;
      this.reduced = o.reducedMotion === "auto" ? prefersReducedMotion() : !!o.reducedMotion;
      R.addClass(root, "iview", "iview-loading");
      if (this.rtl) {
        R.addClass(root, "iview-rtl");
        if (direction !== "rtl") R.set(root, "dir", "rtl");
      }
      if (typeof getComputedStyle === "function" && getComputedStyle(root).position === "static") {
        R.style(root, { position: "relative" });
      }
      R.set(root, "role", "region");
      R.set(root, "aria-roledescription", "carousel");
      if (!root.hasAttribute("aria-label") && !root.hasAttribute("aria-labelledby")) {
        R.set(root, "aria-label", o.ariaLabel);
      }
      if (o.keyboardNav && !root.hasAttribute("tabindex")) R.set(root, "tabindex", "0");
      R.save(root, "style");
      root.style.setProperty("--iview-direction-nav-opacity", String(o.directionNavHoverOpacity));
      root.style.setProperty("--iview-control-nav-opacity", String(o.controlNavHoverOpacity));
      this._originalNodes = Array.from(root.childNodes);
      this.stage = createEl("div", "iviewSlider", { "aria-live": "off" });
      for (const node of this._originalNodes) this.stage.appendChild(node);
      root.appendChild(this.stage);
      const slideEls = Array.from(this.stage.children);
      this.total = slideEls.length;
      this._slides = slideEls.map((el, i) => this._setupSlide(el, i));
      if (!this.total) {
        if (typeof console !== "undefined") console.warn("iView: no slides found in", root);
        while (this.stage.firstChild) root.insertBefore(this.stage.firstChild, this.stage);
        this.stage.remove();
        this.stage = null;
        R.restore();
        this._destroyed = true;
        instances.delete(root);
        return;
      }
      const cs = getComputedStyle(root);
      const cw = root.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      const ch = root.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
      const hasBox = cw > 0 && ch > 0;
      this.width = toNumber(o.width, 0) || (hasBox ? cw : 0);
      this.height = toNumber(o.height, 0) || (hasBox ? ch : 0);
      if (this.width && this.height) this._layout();
      let start = o.randomStart ? Math.floor(Math.random() * this.total) : Math.floor(o.startSlide) || 0;
      this.index = Math.min(Math.max(0, start), this.total - 1);
      this._preloader = createEl("div", "iview-preloader", { "aria-hidden": "true" });
      this._preloaderBar = createEl("div");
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
        image: slideAttr(el, "image"),
        thumbnail: slideAttr(el, "thumbnail"),
        transition: slideAttr(el, "transition"),
        easing: slideAttr(el, "easing"),
        pauseTime: toNumber(slideAttr(el, "pausetime"), null),
        type: (slideAttr(el, "type") || "").toLowerCase(),
        link: slideAttr(el, "link"),
        target: slideAttr(el, "target"),
        alt: slideAttr(el, "alt") || "",
        usemap: slideAttr(el, "usemap"),
        autoplay: slideAttr(el, "autoplay") !== null && slideAttr(el, "autoplay") !== "false",
        captions: [],
        video: null,
        imgEl: null,
        linkEl: null
      };
      R.addClass(el, "iview-slide");
      R.style(el, { display: "none" });
      R.set(el, "role", "group");
      R.set(el, "aria-roledescription", "slide");
      if (!el.hasAttribute("aria-label")) {
        R.set(el, "aria-label", o.slideLabel.replace("{n}", String(i + 1)).replace("{total}", String(this.total || i + 1)));
      }
      if (slide.type === "video") this._setupVideo(slide);
      if (slide.image) {
        slide.imgEl = createEl("img", "iview-slide-image", {
          alt: slide.alt,
          draggable: "false",
          decoding: "async",
          usemap: slide.usemap || false
        });
        css(slide.imgEl, {
          objectFit: o.imageFit,
          objectPosition: o.imageFit === "none" ? "0 0" : ""
        });
        el.insertBefore(slide.imgEl, el.firstChild);
      }
      if (slide.link && !slide.video) {
        slide.linkEl = createEl("a", "iview-link", {
          href: slide.link,
          target: slide.target || false,
          rel: slide.target === "_blank" ? "noopener noreferrer" : false,
          "aria-label": slide.alt || el.getAttribute("aria-label") || slide.link
        });
        el.insertBefore(slide.linkEl, slide.imgEl ? slide.imgEl.nextSibling : el.firstChild);
      }
      for (const cap of el.querySelectorAll(".iview-caption")) {
        if (slide.video && slide.video.panel.contains(cap)) continue;
        const contain = createEl("div", "caption-contain");
        while (cap.firstChild) contain.appendChild(cap.firstChild);
        cap.appendChild(contain);
        R.save(cap, "style");
        slide.captions.push({
          el: cap,
          contain,
          cssText: cap.style.cssText,
          fx: (attr(cap, "data-transition") || "fade").trim().toLowerCase(),
          speed: toNumber(attr(cap, "data-speed"), null),
          easing: attr(cap, "data-easing"),
          x: attr(cap, "data-x"),
          y: attr(cap, "data-y"),
          width: toNumber(attr(cap, "data-width"), null),
          height: toNumber(attr(cap, "data-height"), null)
        });
        css(cap, { opacity: 0 });
      }
      return slide;
    }
    /** Move the slide's media (iframe, video...) into a drop-down panel. */
    _setupVideo(slide) {
      const R = this._restore;
      const media = Array.from(slide.el.children).find((c) => !c.classList.contains("iview-caption"));
      if (!media) return;
      const label = this.options.closeLabel;
      const panel = createEl("div", "iview-video-show");
      const container = createEl("div", "iview-video-container");
      const close = createEl("a", "iview-video-close", {
        role: "button",
        tabindex: "0",
        title: label,
        "aria-label": label,
        "data-action": "close-video"
      }, ["\u02DF"]);
      const placeholder = document.createComment("iview-video");
      media.parentNode.insertBefore(placeholder, media);
      container.append(close, media);
      panel.appendChild(container);
      css(panel, { display: "none" });
      slide.el.appendChild(panel);
      R.addClass(slide.el, "iview-video");
      R.set(slide.el, "tabindex", "0");
      const isFrame = media.tagName === "IFRAME";
      const src = isFrame ? attr(media, "src", "data-src") : null;
      if (isFrame) {
        R.save(media, "src");
        R.save(media, "allow");
        media.removeAttribute("src");
        if (!media.hasAttribute("allow")) media.setAttribute("allow", "autoplay; fullscreen; picture-in-picture");
      }
      slide.video = { panel, media, placeholder, isFrame, src, open: false };
    }
    _bindEvents() {
      const root = this.root;
      const o = this.options;
      const on = (target, type, fn, capture) => this._listen(target, type, fn, capture);
      on(root, "click", (e) => this._onClick(e), true);
      on(root, "keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " " || e.target === root || !e.target.closest) return;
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
      on(root, "pointerenter", (e) => {
        if (e.pointerType === "touch") return;
        root.classList.add("iview-hover");
        if (o.pauseOnHover) {
          this._state.hover = true;
          this._syncClock();
        }
      });
      on(root, "pointerleave", () => {
        root.classList.remove("iview-hover");
        if (this._state.hover) {
          this._state.hover = false;
          this._syncClock();
        }
      });
      if (o.keyboardNav) on(document, "keydown", (e) => this._onKey(e));
      if (o.touchNav) {
        on(root, "pointerdown", (e) => this._onPointerDown(e));
        on(root, "pointerup", (e) => this._onPointerUp(e));
        on(root, "pointercancel", () => {
          this._swipe = null;
        });
        on(root, "dragstart", (e) => {
          if (e.target && e.target.closest && e.target.closest(".iviewSlider")) e.preventDefault();
        });
      }
      if (o.pauseOnHidden && typeof document.hidden === "boolean") {
        on(document, "visibilitychange", () => {
          this._state.hidden = document.hidden;
          this._syncClock();
        });
        this._state.hidden = document.hidden;
      }
      if (typeof ResizeObserver === "function") {
        this._ro = new ResizeObserver(() => this._layout());
        this._ro.observe(root);
      } else if (typeof window !== "undefined") {
        on(window, "resize", () => this._layout());
      }
    }
    async _preload() {
      const o = this.options;
      const first = this._slides[this.index];
      const sources = o.preload === "all" ? this._slides.map((s) => s.image).filter(Boolean) : [first.image].filter(Boolean);
      let done = 0;
      const results = await Promise.all(sources.map((src) => _IView.loadImage(src).then((img) => {
        done++;
        if (this._preloaderBar) this._preloaderBar.style.width = done / sources.length * 100 + "%";
        return img;
      })));
      if (this._destroyed) return;
      const firstImage = results.find((r) => r && r.src === first.image) || null;
      this._start(firstImage);
    }
    _start(firstImage) {
      const o = this.options;
      const root = this.root;
      if (!this.width || !this.height) {
        const iw = firstImage && firstImage.ok ? firstImage.width : 0;
        const ih = firstImage && firstImage.ok ? firstImage.height : 0;
        if (!this.width && !this.height) {
          this.width = iw || 900;
          this.height = ih || 500;
        } else if (!this.height) {
          this.height = iw ? Math.round(this.width * ih / iw) : Math.round(this.width * 0.5556);
        } else {
          this.width = ih ? Math.round(this.height * iw / ih) : Math.round(this.height * 1.8);
        }
      }
      this._layout();
      if (this._preloader) {
        this._preloader.remove();
        this._preloader = this._preloaderBar = null;
      }
      root.classList.remove("iview-loading");
      this._restore.addClass(root, "iview-ready");
      const multi = this.total > 1;
      const type = multi ? timerType(o.timer) : null;
      if (type) {
        this.timer = new Timer(root, o, type, this.rtl);
        this.timer.el.setAttribute("data-action", "toggle");
      }
      if (multi && o.directionNav) this._buildDirectionNav();
      if (multi && o.controlNav) this._buildControlNav();
      const slide = this._slides[this.index];
      this._showSlide(slide, firstImage);
      this._duration = this._pauseTimeOf(slide);
      this._updateControls();
      this._updatePlayState();
      this._state.busy = false;
      this._emit("load", this._detail(this.index, this.index));
      if (this.index === this.total - 1) this._emit("lastSlide", this._detail(this.index, this.index));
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
        if (slide.image) await _IView.loadImage(slide.image);
      }
    }
    _buildDirectionNav() {
      const o = this.options;
      const nav = createEl("div", "iview-directionNav");
      const prev = createEl("a", this.rtl ? "iview-nextNav" : "iview-prevNav", {
        role: "button",
        tabindex: "0",
        title: o.previousLabel,
        "aria-label": o.previousLabel,
        "data-action": "prev"
      }, [o.previousLabel]);
      const next = createEl("a", this.rtl ? "iview-prevNav" : "iview-nextNav", {
        role: "button",
        tabindex: "0",
        title: o.nextLabel,
        "aria-label": o.nextLabel,
        "data-action": "next"
      }, [o.nextLabel]);
      nav.append(prev, next);
      this.root.appendChild(nav);
      this._directionNav = nav;
    }
    _buildControlNav() {
      const o = this.options;
      const rtl = this.rtl;
      const nav = createEl("div", "iview-controlNav");
      const items = createEl("div", "iview-items");
      const list = createEl("ul");
      const withButtons = !o.directionNav && o.controlNavNextPrev;
      const label = (i) => o.slideLabel.replace("{n}", String(i + 1)).replace("{total}", String(this.total));
      this._controls = this._slides.map((slide, i) => {
        const thumb = slide.thumbnail || slide.image;
        const a = createEl("a", "iview-control", {
          rel: String(i),
          role: "button",
          tabindex: "0",
          "aria-label": label(i),
          "data-action": "goto",
          "data-index": String(i)
        });
        if (o.controlNavThumbs && thumb) {
          a.appendChild(createEl("img", "", { src: thumb, alt: "", loading: "lazy", draggable: "false" }));
        } else {
          a.textContent = String(i + 1);
        }
        const li = createEl("li", "", null, [a]);
        list.appendChild(li);
        return a;
      });
      if (rtl) {
        nav.setAttribute("dir", "ltr");
        Array.from(list.children).reverse().forEach((li) => list.appendChild(li));
      }
      items.appendChild(list);
      const prev = withButtons ? createEl("a", rtl ? "iview-controlNextNav" : "iview-controlPrevNav", {
        role: "button",
        tabindex: "0",
        title: o.previousLabel,
        "aria-label": o.previousLabel,
        "data-action": "prev"
      }, [o.previousLabel]) : null;
      const next = withButtons ? createEl("a", rtl ? "iview-controlPrevNav" : "iview-controlNextNav", {
        role: "button",
        tabindex: "0",
        title: o.nextLabel,
        "aria-label": o.nextLabel,
        "data-action": "next"
      }, [o.nextLabel]) : null;
      if (rtl) nav.append(...[next, items, prev].filter(Boolean));
      else nav.append(...[prev, items, next].filter(Boolean));
      this.root.appendChild(nav);
      this._controlNav = nav;
      this._navPrev = prev;
      this._navNext = next;
      if (!o.controlNavThumbs && o.controlNavTooltip) this._buildTooltip(items);
    }
    _buildTooltip(items) {
      const tooltip = createEl("div", "iview-tooltip", { "aria-hidden": "true", dir: "ltr" });
      const holder = createEl("div", "holder");
      const container = createEl("div", "container");
      for (const slide of this._slides) {
        const box = createEl("div", "", { rel: String(slide.index) });
        const src = slide.thumbnail || slide.image;
        if (src) box.appendChild(createEl("img", "", { src, alt: "", loading: "lazy", draggable: "false" }));
        container.appendChild(box);
      }
      holder.appendChild(container);
      tooltip.appendChild(holder);
      css(tooltip, { display: "none", opacity: 0 });
      this.root.appendChild(tooltip);
      this._tooltip = { el: tooltip, holder, container, visible: false, hideTimer: null };
      const show = (e) => {
        const a = e.target.closest && e.target.closest("a.iview-control");
        if (a) this._showTooltip(a);
      };
      const hide = (e) => {
        const a = e.target.closest && e.target.closest("a.iview-control");
        if (a) this._hideTooltip();
      };
      this._listen(items, "pointerover", show);
      this._listen(items, "pointerout", hide);
      this._listen(items, "focusin", show);
      this._listen(items, "focusout", hide);
    }
    _showTooltip(a) {
      const t = this._tooltip;
      const o = this.options;
      clearTimeout(t.hideTimer);
      const i = toNumber(a.getAttribute("data-index"), 0);
      const wasVisible = t.visible;
      t.visible = true;
      t.el.style.display = "block";
      const rr = this.root.getBoundingClientRect();
      const ar = a.getBoundingClientRect();
      const x = ar.left - rr.left - t.el.offsetWidth / 2 + o.tooltipX;
      const y = ar.top - rr.top - t.el.offsetHeight + o.tooltipY;
      const duration = this.reduced ? 0 : 300;
      if (wasVisible) {
        animate(t.el, null, { left: x, top: y, opacity: 1 }, { duration, easing: "swing", owner: this._uiOwner });
      } else {
        css(t.el, { left: x, top: y });
        animate(t.el, null, { opacity: 1 }, { duration, easing: "swing", owner: this._uiOwner });
      }
      const item = t.container.children[i];
      const left = item ? item.offsetLeft - t.container.offsetLeft : 0;
      if (typeof t.holder.scrollTo === "function") {
        t.holder.scrollTo({ left, behavior: wasVisible && !this.reduced ? "smooth" : "auto" });
      } else {
        t.holder.scrollLeft = left;
      }
    }
    _hideTooltip() {
      const t = this._tooltip;
      clearTimeout(t.hideTimer);
      t.hideTimer = this._later(() => {
        t.visible = false;
        animate(t.el, null, { opacity: 0 }, { duration: this.reduced ? 0 : 300, easing: "swing", owner: this._uiOwner }).then((finished) => {
          if (finished && !t.visible) t.el.style.display = "none";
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
      this.stage.style.transformOrigin = this.rtl ? "100% 0" : "0 0";
      const cs = getComputedStyle(root);
      const avail = root.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      if (avail <= 0) return;
      if (Math.abs(avail - this._lastAvail) < 0.5) return;
      this._lastAvail = avail;
      const scale = avail / W;
      this.scale = scale;
      const scaled = Math.abs(scale - 1) > 1e-4;
      css(this.stage, {
        transform: scaled ? "scale(" + scale + ")" : "",
        marginBottom: scaled ? H * scale - H : "",
        marginInlineEnd: scaled ? W * scale - W : ""
      });
      root.style.height = "auto";
    }
    // ------------------------------------------------------------- navigation
    /** Go to the next slide. Resolves `false` if the slider is busy. */
    next() {
      return this._navigate(this.index + 1, "next");
    }
    /** Go to the previous slide. */
    prev() {
      return this._navigate(this.index - 1, "prev");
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
      return this._navigate(i, "goto");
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
      if (wrapped) this._emit("end", this._detail(this.index, this.index));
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
      this._emit("beforeChange", this._detail(to, from));
      this.index = to;
      this._updateControls();
      const image = toSlide.image ? await _IView.loadImage(toSlide.image) : null;
      if (this._destroyed) return false;
      let effect = toSlide.transition ? pick(splitList(toSlide.transition)) : null;
      if (!effect) {
        const list = splitList(o.fx);
        effect = list.length > 1 ? pick(list) : list[0] || "random";
      }
      if (effect === "random") effect = pick(TRANSITIONS);
      if (this.reduced) effect = "fade";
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
          owner: this._fxOwner
        });
      } else {
        this._resetCaptions(toSlide);
        css(toSlide.el, { display: "block", zIndex: 3 });
        await fadeElementIn(toSlide.el, speed, easing, this._fxOwner);
      }
      if (this._destroyed) return false;
      for (const piece of this.stage.querySelectorAll(":scope > .iview-strip, :scope > .iview-block")) piece.remove();
      this._hideSlide(fromSlide);
      this._showSlide(toSlide, image);
      this._elapsed = 0;
      this._duration = this._pauseTimeOf(toSlide);
      if (this.timer) {
        this.timer.set(0);
        this.timer.setVisible(true);
      }
      this._state.busy = false;
      this._emit("afterChange", this._detail(to, from));
      if (to === this.total - 1) this._emit("lastSlide", this._detail(to, from));
      this._playCaptions(toSlide);
      if (toSlide.video && toSlide.autoplay) this._openVideo(toSlide);
      this._syncClock();
      return true;
    }
    _showSlide(slide, image) {
      if (slide.imgEl && slide.image && (!image || image.ok) && slide.imgEl.getAttribute("src") !== slide.image) {
        slide.imgEl.src = slide.image;
      }
      css(slide.el, { display: "block", zIndex: "", opacity: "" });
      slide.el.classList.add("iview-active");
      slide.el.removeAttribute("aria-hidden");
    }
    _hideSlide(slide) {
      this._resetCaptions(slide);
      css(slide.el, { display: "none", zIndex: "", opacity: "" });
      slide.el.classList.remove("iview-active");
    }
    _pauseTimeOf(slide) {
      return Math.max(1, slide.pauseTime || this.options.pauseTime);
    }
    _updateControls() {
      if (this._controls) {
        this._controls.forEach((a, i) => {
          const active2 = i === this.index;
          a.classList.toggle("active", active2);
          if (active2) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      }
      if (!this.options.loop) {
        const atStart = this.index === 0;
        const atEnd = this.index === this.total - 1;
        for (const el of this.root.querySelectorAll('[data-action="prev"]')) {
          el.classList.toggle("iview-disabled", atStart);
          el.setAttribute("aria-disabled", String(atStart));
        }
        for (const el of this.root.querySelectorAll('[data-action="next"]')) {
          el.classList.toggle("iview-disabled", atEnd);
          el.setAttribute("aria-disabled", String(atEnd));
        }
      }
    }
    // --------------------------------------------------------------- captions
    _resetCaptions(slide) {
      stop(this._captionOwner);
      for (const cap of slide.captions) {
        cap.el.style.cssText = cap.cssText;
        cap.el.style.opacity = "0";
        cap.contain.style.cssText = "";
      }
    }
    /** Animate the slide's captions in, one after another (#18: every time). */
    _playCaptions(slide) {
      var _a, _b;
      const o = this.options;
      const W = this.width;
      const H = this.height;
      let delay = 0;
      stop(this._captionOwner);
      for (const cap of slide.captions) {
        const el = cap.el;
        const contain = cap.contain;
        el.style.cssText = cap.cssText;
        el.style.opacity = "0";
        contain.style.cssText = "";
        if (cap.width !== null) el.style.width = cap.width + "px";
        if (cap.height !== null) el.style.height = cap.height + "px";
        const cs = getComputedStyle(el);
        const w = cap.width !== null ? cap.width : parseFloat(cs.width) || el.offsetWidth;
        const h = cap.height !== null ? cap.height : parseFloat(cs.height) || el.offsetHeight;
        const ow = el.offsetWidth || w;
        const oh = el.offsetHeight || h;
        let x = captionPosition(cap.x, W, ow);
        const y = captionPosition(cap.y, H, oh);
        if (this.rtl) x = W - x - ow;
        let fx = CAPTION_EFFECTS[cap.fx.replace(/[\s_-]/g, "")] || "fade";
        if (this.rtl && CAPTION_RTL_MIRROR[fx]) fx = CAPTION_RTL_MIRROR[fx];
        if (this.reduced) fx = "fade";
        const start = { opacity: 0, top: y, left: x, width: w, height: h };
        const inner = { opacity: 0, top: 0, left: 0 };
        switch (fx) {
          case "wipedown":
            start.top = y - h;
            inner.top = h * 4;
            break;
          case "wipeup":
            start.top = y + h;
            inner.top = -h * 2;
            break;
          case "wiperight":
            start.left = x - w;
            inner.left = w * 3;
            break;
          case "wipeleft":
            start.left = x + w;
            inner.left = -w;
            break;
          case "expanddown":
            start.height = 0;
            inner.top = h * 4;
            break;
          case "expandup":
            start.top = y + h;
            start.height = 0;
            inner.top = -h * 2;
            break;
          case "expandright":
            start.width = 0;
            inner.left = w * 3;
            break;
          case "expandleft":
            start.left = x + w;
            start.width = 0;
            inner.left = -w;
            break;
          default:
            break;
        }
        css(contain, { position: "relative", width: w, height: h });
        const speed = this.reduced ? Math.min((_a = cap.speed) != null ? _a : o.captionSpeed, 200) : (_b = cap.speed) != null ? _b : o.captionSpeed;
        const easing = cap.easing || o.captionEasing;
        const opacity = o.captionOpacity;
        animate(el, start, { opacity, top: y, left: x, width: w, height: h }, {
          duration: speed,
          easing,
          delay,
          owner: this._captionOwner
        });
        animate(contain, inner, { opacity, top: 0, left: 0 }, {
          duration: speed,
          easing,
          delay: delay + 100,
          owner: this._captionOwner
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
        v.media.setAttribute("src", o.videoAutoplay ? withAutoplay(v.src) : v.src);
      } else if (typeof v.media.play === "function" && o.videoAutoplay) {
        const p = v.media.play();
        if (p && typeof p.catch === "function") p.catch(() => {
        });
      }
      css(v.panel, { display: "block" });
      animate(v.panel, { top: -this.height }, { top: 0 }, {
        duration: this.reduced ? 0 : 1e3,
        easing: "easeOutBounce",
        owner: v
      });
      this._emit("videoOpen", this._detail(slide.index, slide.index));
    }
    /** Close the video panel and stop playback (#6). */
    _closeVideo(slide, immediate = false) {
      const v = slide && slide.video;
      if (!v || !v.open) return;
      v.open = false;
      if (v.isFrame) v.media.removeAttribute("src");
      else if (typeof v.media.pause === "function") v.media.pause();
      const done = () => {
        css(v.panel, { display: "none" });
        if (this._state.video && !this._slides.some((s) => s.video && s.video.open)) {
          this._state.video = false;
          this._syncClock();
        }
      };
      stop(v);
      if (immediate || this.reduced) {
        css(v.panel, { top: -this.height });
        done();
      } else {
        animate(v.panel, null, { top: -this.height }, { duration: 1e3, easing: "easeOutBounce", owner: v }).then(done);
      }
      this._emit("videoClose", this._detail(slide.index, slide.index));
    }
    // ------------------------------------------------------------------ input
    _onClick(e) {
      if (this._suppressClick) {
        this._suppressClick = false;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const target = (
        /** @type {Element} */
        e.target
      );
      if (!target || !target.closest) return;
      const actionEl = target.closest("[data-action]");
      if (actionEl && this.root.contains(actionEl)) {
        const action = actionEl.getAttribute("data-action");
        e.preventDefault();
        if (actionEl.getAttribute("aria-disabled") === "true") return;
        if (action === "prev") this.prev();
        else if (action === "next") this.next();
        else if (action === "goto") this.goTo(toNumber(actionEl.getAttribute("data-index"), -1));
        else if (action === "toggle") this.toggle();
        else if (action === "close-video") this._closeVideo(this._slides[this.index]);
        return;
      }
      const slide = this._slides && this._slides[this.index];
      if (slide && slide.video && !slide.video.open && slide.el.contains(target) && !target.closest(".iview-caption") && !target.closest(".iview-video-show")) {
        this._openVideo(slide);
      }
    }
    _onKey(e) {
      if (this._destroyed || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const key = e.key;
      if (key !== "ArrowLeft" && key !== "ArrowRight" && key !== "Left" && key !== "Right") return;
      const t = (
        /** @type {HTMLElement} */
        e.target
      );
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ""))) return;
      const active2 = document.activeElement;
      let focused = null;
      for (let n = active2; n && n !== document.body; n = n.parentElement) {
        if (instances.has(
          /** @type {HTMLElement} */
          n
        )) {
          focused = n;
          break;
        }
      }
      if (focused && focused !== this.root) return;
      if (focused) e.preventDefault();
      const right = key === "ArrowRight" || key === "Right";
      const forward = this.rtl ? !right : right;
      if (forward) this.next();
      else this.prev();
    }
    _onPointerDown(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const t = (
        /** @type {Element} */
        e.target
      );
      if (t.closest && t.closest(".iview-directionNav, .iview-controlNav, .iview-timer, .iview-video-show, .iview-tooltip")) return;
      this._swipe = { x: e.clientX, y: e.clientY, t: now() };
    }
    _onPointerUp(e) {
      const s = this._swipe;
      this._swipe = null;
      if (!s) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (now() - s.t < 1e3 && Math.abs(dx) > 30 && Math.abs(dy) < 75) {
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
      this.stage.setAttribute("aria-live", s.paused ? "polite" : "off");
    }
    _advance() {
      if (!this.options.loop && this.index === this.total - 1) {
        this._state.paused = true;
        this._updatePlayState();
        this._syncClock();
        this._emit("end", this._detail(this.index, this.index));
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
      this._emit("play", this._detail(this.index, this.index));
      return this;
    }
    /** Pause automatic advancing. The timer keeps its progress. */
    pause() {
      if (this._destroyed || this._state.paused) return this;
      this._state.paused = true;
      this._updatePlayState();
      this._syncClock();
      this._emit("pause", this._detail(this.index, this.index));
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
      this.root.classList.toggle("iview-paused", this._state.paused);
    }
    // ----------------------------------------------------------------- events
    /**
     * Listen to an event: load, beforeChange, afterChange, lastSlide, end,
     * play, pause, videoOpen, videoClose, destroy.
     */
    on(name, handler) {
      (this._handlers[name] || (this._handlers[name] = /* @__PURE__ */ new Set())).add(handler);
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
        instance: this
      };
    }
    _emit(name, detail) {
      const callback = CALLBACKS[name] && this.options[CALLBACKS[name]];
      const call = (fn) => {
        try {
          fn.call(this, detail);
        } catch (err) {
          if (typeof console !== "undefined") console.error("iView:", err);
        }
      };
      if (typeof callback === "function") call(callback);
      if (this._handlers[name]) for (const fn of Array.from(this._handlers[name])) call(fn);
      if (typeof CustomEvent === "function") {
        this.root.dispatchEvent(new CustomEvent("iview:" + name.toLowerCase(), { detail, bubbles: true }));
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
      this._emit("destroy", this._detail(this.index, this.index));
      this._destroyed = true;
      if (this._frame !== null) caf(this._frame);
      this._frame = null;
      stop(this._fxOwner);
      stop(this._captionOwner);
      stop(this._uiOwner);
      for (const id of this._timeouts) clearTimeout(id);
      this._timeouts.clear();
      if (this._tooltip) clearTimeout(this._tooltip.hideTimer);
      for (const fn of this._cleanups) fn();
      this._cleanups = [];
      if (this._ro) this._ro.disconnect();
      for (const slide of this._slides || []) {
        const v = slide.video;
        if (v) {
          stop(v);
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
        slide.el.classList.remove("iview-active");
      }
      for (const el of [this._preloader, this._directionNav, this._controlNav, this._tooltip && this._tooltip.el]) {
        if (el) el.remove();
      }
      if (this.timer) this.timer.destroy();
      if (this.stage) {
        for (const piece of this.stage.querySelectorAll(".iview-strip, .iview-block")) piece.remove();
        while (this.stage.firstChild) this.root.insertBefore(this.stage.firstChild, this.stage);
        this.stage.remove();
      }
      this._restore.restore();
      this.root.classList.remove("iview-hover", "iview-paused");
      instances.delete(this.root);
      this._handlers = {};
    }
    // ----------------------------------------------------------------- static
    /** Get the instance attached to an element, if any. */
    static getInstance(target) {
      const el = resolveElement(target);
      return el && instances.get(el) || null;
    }
    /**
     * Create sliders for every element matching a selector (or in a list).
     * @returns {IView[]}
     */
    static init(targets, options) {
      const els = typeof targets === "string" ? Array.from(document.querySelectorAll(targets)) : targets && typeof targets.length === "number" && !targets.nodeType ? Array.from(targets) : [targets];
      return els.filter(Boolean).map((el) => new _IView(el, options));
    }
  };
  function withAutoplay(src) {
    try {
      const url = new URL(src, typeof location !== "undefined" ? location.href : void 0);
      if (!url.searchParams.has("autoplay")) url.searchParams.set("autoplay", "1");
      return url.toString();
    } catch (e) {
      return src + (src.indexOf("?") === -1 ? "?" : "&") + "autoplay=1";
    }
  }
  IView.version = VERSION;
  IView.defaults = defaults;
  IView.easing = easings;
  IView.transitions = TRANSITIONS.slice();
  IView.loadImage = loadImage;
  IView.resolveEasing = resolveEasing;

  // src/jquery.js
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

  // src/entries/browser-jquery.js
  if (typeof window !== "undefined") window.IView = jquery_default;
})();
