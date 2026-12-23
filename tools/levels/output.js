/** @file Where pictures go: a folder outside the repository. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { ROOT } from './load.js';

export function outputDir(/** @type {string | undefined} */ asked) {
  const dir = resolve(asked ?? join(tmpdir(), 'pips-burrow-levels'));
  const inside = relative(ROOT, dir);
  if (!inside.startsWith('..') && !isAbsolute(inside)) throw new Error('pictures do not go into the repository: give a folder outside it with --out');
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** The SVG, and a PNG beside it when a browser can be started. @returns {Promise<string[]>} */
export async function writePicture(/** @type {string} */ base, /** @type {string} */ svg) {
  writeFileSync(`${base}.svg`, svg);
  const files = [`${base}.svg`];
  try {
    const { chromium } = await import('playwright');
    const browser = await chromium.launch().catch(() => chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }));
    try {
      const page = await browser.newPage();
      const [, width, height] = /width="(\d+)" height="(\d+)"/.exec(svg) ?? [];
      await page.setViewportSize({ width: Number(width), height: Number(height) });
      await page.setContent(`<style>body{margin:0}</style>${svg}`);
      await page.screenshot({ path: `${base}.png` });
      files.push(`${base}.png`);
    } finally {
      await browser.close();
    }
  } catch (error) {
    console.warn(`no PNG, only the SVG: ${String(/** @type {Error} */ (error).message).split('\n')[0]}`);
  }
  return files;
}
