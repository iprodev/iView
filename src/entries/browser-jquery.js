// Entry for the jQuery <script> build: exposes window.IView and registers
// $.fn.iView on window.jQuery (load jQuery first).
import IView from '../jquery.js';

if (typeof window !== 'undefined') window.IView = IView;
