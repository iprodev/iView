# Changelog

## 3.0.0 — 2026-12-01

A rewrite in plain JavaScript. jQuery, Raphael.js and jQuery Easing are no longer required, and an optional adapter keeps the v2 jQuery API working on jQuery 3 and 4. See "Upgrading from v2" in the README.

### Added

- Dependency-free core: `new IView(element, options)`, with ES module, CommonJS and `<script>` builds plus TypeScript types.
- jQuery adapter (`dist/jquery.iview.js`): `$(el).iView(options)`, `$(el).iView('method')`, `$(el).iView('instance')`, and the v2 commands `trigger('iView:pause' | 'iView:play' | 'iView:next' | 'iView:previous' | 'iView:goSlide')`.
- API: `next()`, `prev()`, `goTo(i)`, `play()`, `pause()`, `toggle()`, `refresh()`, `destroy()`, `on()` / `off()`, `IView.getInstance()`, `IView.init()`.
- DOM events: `iview:load`, `iview:beforechange`, `iview:afterchange`, `iview:lastslide`, `iview:end`, `iview:play`, `iview:pause`, `iview:videoopen`, `iview:videoclose`, `iview:destroy`.
- Right-to-left support (`rtl: 'auto'`): mirrored buttons, bullets, timer, caption positions, effects, arrow keys and swipes. (#11)
- Whole-slide links: `data-iview-link` and `data-iview-target`. (#1, #13)
- Slides without an image (text or HTML only) fade in. (#5)
- `timer: 'none'` (or `false`) hides the timer. (#4)
- `data-iview-autoplay` opens a video slide as soon as it is shown; `videoAutoplay` starts playback when a video opens. (#20)
- Image maps on slide images: `data-iview-usemap`. (#7)
- Options: `loop`, `pauseOnHidden`, `width` / `height`, `responsive`, `imageFit`, `rtl`, `reducedMotion`, `preload`, `videoAutoplay`, `slideLabel`, `ariaLabel`.
- Captions accept percentages (`data-x="10%"`) and are centered when `data-x` / `data-y` are missing.
- The caption effect names from the v2 docs (`wipeTop`, `wipeBottom`, `expandTop`, `expandBottom`) now work.
- Accessibility: carousel and slide roles and labels, keyboard-focusable buttons (Enter / Space), `data-iview-alt` alt text, polite announcements while paused, and quick fades when the OS asks for reduced motion.
- `data-iview-*` attributes (valid HTML). The v2 `data-iview:*` form still works.
- Demos: RTL (Persian), jQuery, and "New in v3" pages; every demo is responsive.
- Unit tests (Vitest), including jQuery 3 and 4, and a GitHub Actions workflow.

### Changed

- Timers are drawn with SVG instead of Raphael.js, and the countdown uses `requestAnimationFrame`.
- All transitions run on one shared animation loop; the 30 jQuery Easing curves are built in.
- Responsive mode scales the slider with a transform and margins, so the container keeps its natural height and content after the stage (a thumbnail bar) is not covered.
- Each slide's image is an `<img class="iview-slide-image">`, sized with `imageFit`.
- Images load on demand: the slider starts as soon as the first image is ready (`preload: 'first'`).
- Video players load only when opened, and the player panel always fills the slider.
- `onLastSlide` fires when the last slide is shown, as documented (v2 fired it when leaving it).
- Callbacks receive `{ index, previous, total, slide, instance }`.
- Keyboard arrows only move the focused slider when one has focus; they are ignored while typing in a form field.
- Generated IDs became classes so several sliders can share a page: `.iview-timer`, `.iview-preloader`, `.iview-tooltip`. The bar timer's inner element is `.iview-timer-bar`.
- Skins: updated for the new class names, made fluid, and skin 4 got bullet styles. (#3)
- `slice-*` effect names (used in the old demo) map to `strip-*`.
- Copyright: Hemin Chawroka Yekshava (iProDev).

### Fixed

- Errors on jQuery 1.9 and later (`.live()` was removed from jQuery). (#22, #12; supersedes #14 and #16)
- `onSlideshowEnd`, the spelling in the docs, was never called. Both spellings work now. (#19)
- Caption animations played only the first time a slide was shown. (#18)
- `TypeError: iv.pieTimer is undefined` with a single slide. (#17)
- `touchNav: false` did not disable swiping. (#2)
- A playing video kept playing after moving to another slide. (#6)
- The video panel was misplaced in sliders wider than 900px. (#10)
- Captions are measured every time they are shown, which should also cover the text overflow in #8.
- `fx: 'random'` could pick a missing effect (off-by-one) and fell back to fade.
- The block shuffle was biased.
- Keyboard handlers fired for every slider on the page and could never be removed.

### Removed

- The dependencies on jQuery, Raphael.js and jQuery Easing.
- `js/` (jQuery 1.7.1, Raphael, jQuery Easing, jquery.fullscreen, the packed builds), `css/` and `documentation/` (now the README), including stray `__MACOSX` and `.DS_Store` files.
- Internet Explorer support.

## 2.0.1 — 2012-08-17

The last v2 release, available at commit [`455079d`](https://github.com/iprodev/iview/tree/455079da63492180af78fa78f90a3bce0f7601f7).
