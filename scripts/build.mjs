/**
 * Builds dist/ with esbuild.
 *
 *   dist/iview.esm.js          ES module (bundlers, <script type="module">)
 *   dist/iview.cjs             CommonJS (require)
 *   dist/iview.js              <script> build, exposes window.IView
 *   dist/iview.min.js          minified <script> build
 *   dist/jquery.iview.js       <script> build + jQuery adapter ($.fn.iView)
 *   dist/jquery.iview.min.js   minified
 *   dist/jquery.iview.esm.js   adapter as ES module (imports ./iview.esm.js)
 *   dist/jquery.iview.cjs      adapter as CommonJS (requires ./iview.cjs)
 *   dist/iview.css, dist/iview.min.css
 *   dist/iview.d.ts
 *
 * Usage: node scripts/build.mjs [--watch]
 */
import { build, context } from 'esbuild';
import { copyFile, mkdir, readFile, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const watch = process.argv.includes('--watch');

const banner = `/*!
 * iView Slider v${pkg.version}
 * ${pkg.homepage.replace('#readme', '')}
 * Copyright (c) 2012-2026 Hemin Chawroka Yekshava (iProDev)
 * Released under the MIT license
 */`;

const shared = {
	absWorkingDir: root,
	bundle: true,
	target: ['es2018'],
	banner: { js: banner },
	legalComments: 'none',
	logLevel: 'info',
};

/** Keep the core out of the adapter's module builds: import the sibling file. */
const externalCore = (file) => ({
	name: 'external-core',
	setup(b) {
		b.onResolve({ filter: /^\.\/iview\.js$/ }, () => ({ path: './' + file, external: true }));
	},
});

const configs = [
	{ entryPoints: ['src/iview.js'], format: 'esm', outfile: 'dist/iview.esm.js' },
	{ entryPoints: ['src/iview.js'], format: 'cjs', outfile: 'dist/iview.cjs' },
	{ entryPoints: ['src/entries/browser.js'], format: 'iife', outfile: 'dist/iview.js' },
	{ entryPoints: ['src/entries/browser.js'], format: 'iife', outfile: 'dist/iview.min.js', minify: true },
	{ entryPoints: ['src/entries/browser-jquery.js'], format: 'iife', outfile: 'dist/jquery.iview.js' },
	{ entryPoints: ['src/entries/browser-jquery.js'], format: 'iife', outfile: 'dist/jquery.iview.min.js', minify: true },
	{ entryPoints: ['src/jquery.js'], format: 'esm', outfile: 'dist/jquery.iview.esm.js', plugins: [externalCore('iview.esm.js')] },
	{ entryPoints: ['src/jquery.js'], format: 'cjs', outfile: 'dist/jquery.iview.cjs', plugins: [externalCore('iview.cjs')] },
	{ entryPoints: ['src/iview.css'], outfile: 'dist/iview.min.css', minify: true, bundle: false, banner: { css: banner } },
];

if (!watch) await rm(resolve(root, 'dist'), { recursive: true, force: true });
await mkdir(resolve(root, 'dist'), { recursive: true });

if (watch) {
	for (const cfg of configs) {
		const ctx = await context({ ...shared, ...cfg });
		await ctx.watch();
	}
	console.log('Watching src/ for changes...');
} else {
	await Promise.all(configs.map((cfg) => build({ ...shared, ...cfg })));
	await copyFile(resolve(root, 'src/iview.css'), resolve(root, 'dist/iview.css'));
	await copyFile(resolve(root, 'src/iview.d.ts'), resolve(root, 'dist/iview.d.ts'));
}
