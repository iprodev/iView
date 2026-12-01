// Entry for the <script> build: exposes window.IView.
import IView from '../iview.js';

if (typeof window !== 'undefined') window.IView = IView;
